"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { auditar, validarPermiso } from "@/lib/auth";
import { conReintento, siguienteCodigo } from "@/lib/correlativos";
import { db } from "@/lib/db";
import { MAX_BYTES, MAX_FOTOS, TIPOS_FOTO } from "@/lib/evidencias";
import { aFechaDb, aHoraDb, hoyIso } from "@/lib/fechas";
import { BUCKET_EVIDENCIAS, createSupabaseAdminClient } from "@/lib/supabase/admin";

const DESCRIPCION_MAX = 500;

export type FotoPorSubir = { nombre: string; tipo: string; tamano: number };
export type SubidaFirmada = { nombre: string; path: string; token: string; tamano: number };

export type ResultadoAtencion =
  | { ok: false; error: string; campos?: Partial<Record<string, string>> }
  | { ok: true; atencionId: string; codigo: string; borrador: boolean; subidas: SubidaFirmada[] };

function nombreSeguro(nombre: string) {
  const limpio = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .slice(-80);
  return limpio || "foto.jpg";
}

/**
 * Registra (o actualiza, si es un borrador propio) una atención en campo.
 * Las fotos no pasan por el servidor: se devuelven URL firmadas para subirlas directo a Storage.
 */
export async function guardarAtencion(formData: FormData, fotos: FotoPorSubir[]): Promise<ResultadoAtencion> {
  const permiso = await validarPermiso("atenciones", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  const usuario = permiso.usuario;

  const texto = (clave: string) => String(formData.get(clave) ?? "").trim();
  const borrador = texto("accion") === "borrador";
  const atencionId = texto("atencionId");
  const clienteId = texto("clienteId").slice(0, 64) || null;
  const origen = texto("origen") === "MOVIL" ? "MOVIL" : "WEB";
  // Registrada en el celular sin señal: llega al recuperar la conexión.
  const creadoOffline = origen === "MOVIL" && texto("sinConexion") === "1";
  const fecha = texto("fecha");
  const hora = texto("hora");
  const tipoId = texto("tipoId");
  const loteId = texto("loteId");
  const responsableId = texto("responsableId");
  const areaTexto = texto("area");
  const descripcion = texto("descripcion").slice(0, DESCRIPCION_MAX);
  const trabajadores = [...new Set(formData.getAll("trabajadores").map(String))].slice(0, 50);

  // Validación (en el servidor: no depende del formulario).
  const campos: Record<string, string> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) campos.fecha = "Indica la fecha.";
  else if (fecha > hoyIso()) campos.fecha = "La fecha no puede ser futura.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) campos.hora = "Indica la hora de inicio.";
  const area = areaTexto ? Number(areaTexto) : null;
  if (area !== null && (!Number.isFinite(area) || area < 0 || area > 9999)) campos.area = "Área no válida.";
  if (!borrador && descripcion.length < 10) campos.descripcion = "Describe el trabajo realizado (mínimo 10 caracteres).";

  const [tipo, lote, responsable, trabajadoresValidos] = await Promise.all([
    tipoId ? db.tipoAtencion.findFirst({ where: { id: tipoId, activo: true }, select: { id: true } }) : null,
    loteId ? db.lote.findUnique({ where: { id: loteId }, select: { id: true } }) : null,
    responsableId
      ? db.usuario.findFirst({
          where: { id: responsableId, activo: true, rol: { in: ["SUPERVISOR", "JEFE_CAMPO"] } },
          select: { id: true },
        })
      : null,
    trabajadores.length
      ? db.trabajador.findMany({ where: { id: { in: trabajadores }, activo: true }, select: { id: true } })
      : [],
  ]);
  if (!tipo) campos.tipo = "Selecciona el tipo de atención.";
  if (!lote) campos.lote = "Selecciona el lote.";
  if (!responsable) campos.responsable = "Selecciona el responsable.";

  for (const foto of fotos) {
    if (!TIPOS_FOTO.includes(foto.tipo) || foto.tamano > MAX_BYTES || foto.tamano <= 0) {
      campos.evidencias = "Solo JPG o PNG de hasta 5 MB.";
    }
  }

  if (Object.keys(campos).length) {
    return { ok: false, error: "Revisa los campos marcados.", campos };
  }

  const datos = {
    fecha: aFechaDb(fecha),
    horaInicio: aHoraDb(hora),
    tipoId: tipo!.id,
    loteId: lote!.id,
    responsableId: responsable!.id,
    areaTrabajadaHa: area === null ? null : new Prisma.Decimal(area),
    descripcion,
    estado: (borrador ? "BORRADOR" : "EN_REVISION") as "BORRADOR" | "EN_REVISION" | "PENDIENTE" | "EN_PROCESO",
  };
  const idsTrabajadores = trabajadoresValidos.map((t) => t.id);

  let atencion: { id: string; codigo: string; evidencias: number };

  if (atencionId) {
    // Se edita un borrador propio, o una atención aún no validada (quien la registró o la jefatura).
    const jefatura = usuario.rol === "ADMINISTRADOR" || usuario.rol === "JEFE_CAMPO";
    const actual = await db.atencion.findFirst({
      where: {
        id: atencionId,
        OR: [
          { estado: "BORRADOR", registradoPorId: usuario.id },
          { estado: { notIn: ["BORRADOR", "COMPLETADA"] }, ...(jefatura ? {} : { registradoPorId: usuario.id }) },
        ],
      },
      select: { id: true, codigo: true, estado: true, _count: { select: { evidencias: true } } },
    });
    if (!actual) return { ok: false, error: "Esta atención ya no se puede editar." };
    if (actual.estado !== "BORRADOR") {
      // Una atención ya registrada no vuelve a borrador y conserva su estado.
      if (borrador) return { ok: false, error: "Una atención registrada no puede volver a borrador." };
      datos.estado = actual.estado as typeof datos.estado;
    }
    if (actual._count.evidencias + fotos.length > MAX_FOTOS) {
      return { ok: false, error: `Puedes adjuntar hasta ${MAX_FOTOS} fotos.`, campos: { evidencias: `Hasta ${MAX_FOTOS} fotos.` } };
    }
    await db.$transaction([
      db.atencion.update({ where: { id: actual.id }, data: datos }),
      db.atencionTrabajador.deleteMany({ where: { atencionId: actual.id } }),
      db.atencionTrabajador.createMany({ data: idsTrabajadores.map((trabajadorId) => ({ atencionId: actual.id, trabajadorId })) }),
      db.auditoria.create({
        data: { usuarioId: usuario.id, accion: "EDITAR", entidad: "atencion", entidadId: actual.codigo, detalle: { estado: datos.estado } },
      }),
    ]);
    atencion = { id: actual.id, codigo: actual.codigo, evidencias: actual._count.evidencias };
  } else {
    if (fotos.length > MAX_FOTOS) {
      return { ok: false, error: `Puedes adjuntar hasta ${MAX_FOTOS} fotos.`, campos: { evidencias: `Hasta ${MAX_FOTOS} fotos.` } };
    }
    // Un mismo envío (clienteId) nunca crea dos registros: al reintentar se devuelve el existente.
    const repetida = clienteId
      ? await db.atencion.findUnique({ where: { clienteId }, select: { id: true, codigo: true, registradoPorId: true } })
      : null;
    if (repetida) {
      if (repetida.registradoPorId !== usuario.id) return { ok: false, error: "Registro duplicado." };
      atencion = { id: repetida.id, codigo: repetida.codigo, evidencias: 0 };
    } else {
      atencion = await conReintento(() =>
        db.$transaction(async (tx) => {
          const codigo = await siguienteCodigo(tx, "atencion");
          const creada = await tx.atencion.create({
            data: {
              ...datos,
              codigo,
              registradoPorId: usuario.id,
              origen,
              clienteId,
              creadoOffline,
              trabajadores: { create: idsTrabajadores.map((trabajadorId) => ({ trabajadorId })) },
            },
            select: { id: true, codigo: true },
          });
          await tx.auditoria.create({
            data: {
              usuarioId: usuario.id,
              accion: "CREAR",
              entidad: "atencion",
              entidadId: codigo,
              detalle: { estado: datos.estado, trabajadores: idsTrabajadores.length, ...(creadoOffline ? { sinConexion: true } : {}) },
            },
          });
          return { ...creada, evidencias: 0 };
        }),
      );
    }
  }

  // URL firmadas para subir cada foto directamente al bucket privado.
  const subidas: SubidaFirmada[] = [];
  if (fotos.length) {
    const storage = createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS);
    for (const [i, foto] of fotos.entries()) {
      const path = `${atencion.codigo}/${Date.now()}_${i}_${nombreSeguro(foto.nombre)}`;
      const { data, error } = await storage.createSignedUploadUrl(path);
      if (error || !data) return { ok: false, error: "No se pudo preparar la subida de fotos. Intenta de nuevo." };
      subidas.push({ nombre: foto.nombre, path: data.path, token: data.token, tamano: foto.tamano });
    }
  }

  revalidatePath("/", "layout");
  return { ok: true, atencionId: atencion.id, codigo: atencion.codigo, borrador, subidas };
}

/** Registra en la base de datos las fotos que el navegador ya subió a Storage. */
export async function confirmarEvidencias(
  atencionId: string,
  archivos: { nombre: string; path: string; tamano: number }[],
): Promise<{ ok: boolean; error?: string; guardadas: number }> {
  const permiso = await validarPermiso("atenciones", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error, guardadas: 0 };

  const jefatura = permiso.usuario.rol === "ADMINISTRADOR" || permiso.usuario.rol === "JEFE_CAMPO";
  const atencion = await db.atencion.findFirst({
    where: { id: atencionId, estado: { not: "COMPLETADA" }, ...(jefatura ? {} : { registradoPorId: permiso.usuario.id }) },
    select: { id: true, codigo: true, _count: { select: { evidencias: true } } },
  });
  if (!atencion) return { ok: false, error: "Atención no encontrada.", guardadas: 0 };

  // Solo se aceptan archivos de la carpeta de esta atención que existan realmente en el bucket.
  const storage = createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS);
  const { data: existentes } = await storage.list(atencion.codigo, { limit: 100 });
  const nombresEnBucket = new Set((existentes ?? []).map((o) => `${atencion.codigo}/${o.name}`));
  const yaRegistradas = new Set(
    (await db.evidencia.findMany({ where: { atencionId }, select: { storagePath: true } })).map((e) => e.storagePath),
  );

  const validas = archivos
    .filter((a) => a.path.startsWith(`${atencion.codigo}/`) && nombresEnBucket.has(a.path) && !yaRegistradas.has(a.path))
    .slice(0, Math.max(0, MAX_FOTOS - atencion._count.evidencias));

  if (validas.length) {
    await db.evidencia.createMany({
      data: validas.map((a) => ({
        atencionId,
        storagePath: a.path,
        nombreArchivo: a.nombre.slice(0, 120),
        tamanoBytes: Math.round(a.tamano),
        tomadaAt: new Date(),
        subidaPorId: permiso.usuario.id,
      })),
    });
    await auditar(permiso.usuario.id, "CREAR", "evidencia", atencion.codigo, { fotos: validas.length });
  }
  revalidatePath("/", "layout");
  return { ok: true, guardadas: validas.length };
}

/**
 * Marca como sincronizada una atención registrada sin señal: el celular ya envió también
 * sus fotos y sus insumos (o la persona decidió descartarlos).
 */
export async function confirmarSincronizacion(atencionId: string): Promise<{ ok: boolean }> {
  const permiso = await validarPermiso("atenciones", "edita");
  if (!permiso.ok) return { ok: false };
  if (!/^[0-9a-f-]{36}$/i.test(atencionId)) return { ok: false };

  const { count } = await db.atencion.updateMany({
    where: { id: atencionId, registradoPorId: permiso.usuario.id, creadoOffline: true, sincronizadoAt: null },
    data: { sincronizadoAt: new Date() },
  });
  if (count) revalidatePath("/", "layout");
  return { ok: true };
}
