import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { EstadoAtencion, OrigenRegistro, Rol } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { aFechaDb, desdeFechaDb, desdeHoraDb, fechaCorta, hoyIso, partesLocales } from "@/lib/fechas";
import { urlFotoPerfil } from "@/lib/perfil";
import { BUCKET_EVIDENCIAS, createSupabaseAdminClient } from "@/lib/supabase/admin";
import { UNIDAD_CORTA } from "@/lib/unidades";

export const POR_PAGINA = 8;

export const ESTADOS_FILTRABLES: EstadoAtencion[] = ["COMPLETADA", "PENDIENTE", "EN_PROCESO", "EN_REVISION"];

export type FiltrosHistorial = {
  q: string;
  desde: string;
  hasta: string;
  sector: string;
  tipo: string;
  estado: EstadoAtencion | "";
  responsable: string;
  origen: OrigenRegistro | "";
  pagina: number;
};

export type FilaHistorial = {
  codigo: string;
  /** Fecha y hora local: "2026-05-16T09:40". */
  fecha: string;
  tipo: string;
  labor: string;
  sector: string;
  lote: string;
  responsable: string;
  responsableFoto: string | null;
  insumo: string | null;
  estado: EstadoAtencion;
};

type Params = Record<string, string | string[] | undefined>;

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function valor(params: Params, clave: string): string {
  const v = params[clave];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/** Lee los filtros de la URL. Sin periodo explícito se usa el mes en curso; "todo" lo quita. */
export function leerFiltros(params: Params): FiltrosHistorial {
  const hoy = hoyIso();
  const periodo = valor(params, "periodo");
  let desde = valor(params, "desde");
  let hasta = valor(params, "hasta");
  const q = valor(params, "q");
  if (periodo === "todo" || (q && !desde && !hasta)) {
    desde = "";
    hasta = "";
  } else if (!ISO.test(desde) || !ISO.test(hasta) || desde > hasta) {
    desde = `${hoy.slice(0, 8)}01`;
    hasta = hoy;
  }
  const estado = valor(params, "estado") as EstadoAtencion;
  const origen = valor(params, "origen") as OrigenRegistro;
  return {
    q: valor(params, "q").slice(0, 80),
    desde,
    hasta,
    sector: valor(params, "sector"),
    tipo: valor(params, "tipo"),
    estado: ESTADOS_FILTRABLES.includes(estado) ? estado : "",
    responsable: valor(params, "responsable"),
    origen: origen === "WEB" || origen === "MOVIL" ? origen : "",
    pagina: Math.max(1, Number.parseInt(valor(params, "pagina"), 10) || 1),
  };
}

export function whereDeFiltros(f: FiltrosHistorial): Prisma.AtencionWhereInput {
  const where: Prisma.AtencionWhereInput = { estado: f.estado || { not: "BORRADOR" } };
  if (f.desde && f.hasta) where.fecha = { gte: aFechaDb(f.desde), lte: aFechaDb(f.hasta) };
  if (f.sector) where.lote = { sector: { nombre: f.sector } };
  if (f.tipo) where.tipo = { nombre: f.tipo };
  if (f.responsable) where.responsable = { usuario: f.responsable };
  if (f.origen) where.origen = f.origen;
  if (f.q) {
    const codigo = f.q.match(/^at-?(\d+)$/i);
    where.OR = [
      { codigo: { contains: codigo ? codigo[1] : f.q, mode: "insensitive" } },
      { descripcion: { contains: f.q, mode: "insensitive" } },
      { tipo: { nombre: { contains: f.q, mode: "insensitive" } } },
    ];
  }
  return where;
}

const seleccionFila = {
  codigo: true,
  fecha: true,
  horaInicio: true,
  estado: true,
  descripcion: true,
  tipo: { select: { nombre: true } },
  lote: { select: { codigo: true, sector: { select: { nombre: true } } } },
  responsable: { select: { id: true, nombres: true, apellidos: true, fotoPath: true } },
  consumos: {
    orderBy: { createdAt: "asc" },
    take: 1,
    select: {
      detalles: {
        take: 1,
        select: { cantidad: true, insumo: { select: { nombre: true, unidad: true } } },
      },
    },
  },
} satisfies Prisma.AtencionSelect;

type FilaDb = Prisma.AtencionGetPayload<{ select: typeof seleccionFila }>;

function aFila(a: FilaDb): FilaHistorial {
  const detalle = a.consumos[0]?.detalles[0];
  return {
    codigo: a.codigo,
    fecha: `${desdeFechaDb(a.fecha)}T${desdeHoraDb(a.horaInicio)}`,
    tipo: a.tipo.nombre,
    labor: a.descripcion,
    sector: a.lote.sector.nombre,
    lote: a.lote.codigo.replace(/^Lote\s*/i, ""),
    responsable: `${a.responsable.nombres} ${a.responsable.apellidos}`,
    responsableFoto: urlFotoPerfil(a.responsable),
    insumo: detalle
      ? `${detalle.insumo.nombre} · ${Number(detalle.cantidad).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${UNIDAD_CORTA[detalle.insumo.unidad]}`
      : null,
    estado: a.estado,
  };
}

const orden: Prisma.AtencionOrderByWithRelationInput[] = [{ fecha: "desc" }, { horaInicio: "desc" }, { codigo: "desc" }];

/** Página de resultados del historial con sus totales. */
export async function listarHistorial(f: FiltrosHistorial) {
  const where = whereDeFiltros(f);
  const [total, completadas] = await Promise.all([
    db.atencion.count({ where }),
    db.atencion.count({ where: { AND: [where, { estado: "COMPLETADA" }] } }),
  ]);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const pagina = Math.min(f.pagina, totalPaginas);
  const filas = await db.atencion.findMany({
    where,
    orderBy: orden,
    skip: (pagina - 1) * POR_PAGINA,
    take: POR_PAGINA,
    select: seleccionFila,
  });
  return { filas: filas.map(aFila), total, completadas, pagina, totalPaginas };
}

/** Todas las filas que cumplen los filtros (para exportar). */
export async function exportarHistorial(f: FiltrosHistorial) {
  const filas = await db.atencion.findMany({
    where: whereDeFiltros(f),
    orderBy: orden,
    select: {
      ...seleccionFila,
      horaFin: true,
      areaTrabajadaHa: true,
      origen: true,
      consumos: {
        select: { codigo: true, detalles: { select: { cantidad: true, insumo: { select: { nombre: true, unidad: true } } } } },
      },
    },
  });
  return filas.map((a) => ({
    codigo: a.codigo,
    fecha: desdeFechaDb(a.fecha),
    horaInicio: desdeHoraDb(a.horaInicio),
    horaFin: a.horaFin ? desdeHoraDb(a.horaFin) : "",
    tipo: a.tipo.nombre,
    descripcion: a.descripcion,
    sector: a.lote.sector.nombre,
    lote: a.lote.codigo,
    areaHa: a.areaTrabajadaHa ? Number(a.areaTrabajadaHa) : "",
    responsable: `${a.responsable.nombres} ${a.responsable.apellidos}`,
    insumos: a.consumos
      .flatMap((c) => c.detalles.map((d) => `${d.insumo.nombre} ${Number(d.cantidad)} ${UNIDAD_CORTA[d.insumo.unidad]}`))
      .join("; "),
    estado: a.estado,
    origen: a.origen,
  }));
}

/** Catálogos para los filtros del historial. */
export async function catalogosHistorial() {
  const [sectores, tipos, responsables] = await Promise.all([
    db.sector.findMany({ orderBy: { nombre: "asc" }, select: { nombre: true } }),
    db.tipoAtencion.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, select: { nombre: true } }),
    db.usuario.findMany({
      where: { atencionesResponsable: { some: {} } },
      orderBy: { nombres: "asc" },
      select: { usuario: true, nombres: true, apellidos: true },
    }),
  ]);
  return {
    sectores: sectores.map((s) => s.nombre),
    tipos: tipos.map((t) => t.nombre),
    responsables: responsables.map((r) => ({ valor: r.usuario, nombre: `${r.nombres} ${r.apellidos}` })),
  };
}

export type DetalleAtencion = {
  id: string;
  codigo: string;
  estado: EstadoAtencion;
  titulo: string;
  registro: string;
  fecha: string;
  horario: string;
  responsable: string;
  ubicacion: string;
  cultivo: string;
  trabajadores: string[];
  descripcion: string;
  insumos: { nombre: string; cantidad: string }[];
  evidencias: { id: string; nombre: string; url: string }[];
  evidenciaResumen: string | null;
  trazabilidad: { titulo: string; detalle: string; pendiente?: boolean }[];
  validable: boolean;
  editable: boolean;
};

const horaLocal = (d: Date) => partesLocales(d).hora;

/** Detalle completo de una atención (para el panel lateral del historial). */
export async function detalleAtencion(
  codigo: string,
  usuario: { id: string; rol: Rol },
): Promise<DetalleAtencion | null> {
  const a = await db.atencion.findFirst({
    where: { codigo, estado: { not: "BORRADOR" } },
    include: {
      tipo: { select: { nombre: true } },
      lote: { include: { sector: { select: { nombre: true } } } },
      responsable: { select: { nombres: true, apellidos: true } },
      registradoPor: { select: { nombres: true, apellidos: true } },
      validadoPor: { select: { nombres: true, apellidos: true } },
      trabajadores: { include: { trabajador: { select: { nombres: true, apellidos: true } } } },
      evidencias: { orderBy: { createdAt: "asc" }, include: { subidaPor: { select: { nombres: true, apellidos: true } } } },
      consumos: {
        orderBy: { createdAt: "asc" },
        include: {
          entregadoPor: { select: { nombres: true, apellidos: true } },
          detalles: { include: { insumo: { select: { nombre: true, unidad: true } } } },
        },
      },
    },
  });
  if (!a) return null;

  const nombre = (p: { nombres: string; apellidos: string }) => `${p.nombres} ${p.apellidos}`;
  const creada = partesLocales(a.createdAt);

  // Insumos agrupados por nombre (una atención puede tener varias entregas).
  const insumos = new Map<string, { cantidad: number; unidad: string }>();
  for (const c of a.consumos) {
    for (const d of c.detalles) {
      const actual = insumos.get(d.insumo.nombre);
      insumos.set(d.insumo.nombre, {
        cantidad: (actual?.cantidad ?? 0) + Number(d.cantidad),
        unidad: UNIDAD_CORTA[d.insumo.unidad],
      });
    }
  }

  let evidencias: DetalleAtencion["evidencias"] = [];
  let evidenciaResumen: string | null = null;
  if (a.evidencias.length) {
    const { data } = await createSupabaseAdminClient()
      .storage.from(BUCKET_EVIDENCIAS)
      .createSignedUrls(a.evidencias.map((e) => e.storagePath), 60 * 30);
    evidencias = a.evidencias.flatMap((e, i) =>
      data?.[i]?.signedUrl ? [{ id: e.id, nombre: e.nombreArchivo, url: data[i].signedUrl }] : [],
    );
    const tomas = a.evidencias.map((e) => e.tomadaAt ?? e.createdAt).sort((x, y) => x.getTime() - y.getTime());
    const primera = partesLocales(tomas[0]);
    const ultima = partesLocales(tomas[tomas.length - 1]);
    const n = a.evidencias.length;
    evidenciaResumen =
      `${n} ${n === 1 ? "foto · tomada" : "fotos · tomadas"} por ${nombre(a.evidencias[0].subidaPor)} el ${fechaCorta(primera.fecha)}` +
      (n > 1 && primera.hora !== ultima.hora ? ` entre ${primera.hora} y ${ultima.hora}` : ` a las ${primera.hora}`);
  }

  const trazabilidad: DetalleAtencion["trazabilidad"] = [
    { titulo: "Registrada en campo", detalle: `${nombre(a.registradoPor)} · ${horaLocal(a.createdAt)}` },
    ...a.consumos.map((c) => ({
      titulo: "Insumos vinculados",
      detalle: `${nombre(c.entregadoPor)} (Almacén) · ${horaLocal(c.createdAt)}`,
    })),
  ];
  if (a.validadoPor && a.validadoAt) {
    trazabilidad.push({ titulo: "Validada por jefatura", detalle: `${nombre(a.validadoPor)} · ${horaLocal(a.validadoAt)}` });
  } else {
    trazabilidad.push({ titulo: "Pendiente de validación", detalle: "Jefatura de campo", pendiente: true });
  }

  const area = a.areaTrabajadaHa ? Number(a.areaTrabajadaHa) : null;
  const jefatura = usuario.rol === "ADMINISTRADOR" || usuario.rol === "JEFE_CAMPO";

  return {
    id: a.id,
    codigo: a.codigo,
    estado: a.estado,
    titulo: `${a.tipo.nombre} — ${a.lote.sector.nombre} · ${a.lote.codigo}`,
    registro: `Registrada por ${nombre(a.registradoPor)} el ${fechaCorta(creada.fecha)} a las ${creada.hora}`,
    fecha: fechaCorta(desdeFechaDb(a.fecha)),
    horario: `${desdeHoraDb(a.horaInicio)} – ${a.horaFin ? desdeHoraDb(a.horaFin) : "en curso"}`,
    responsable: nombre(a.responsable),
    ubicacion: `${a.lote.sector.nombre} · ${a.lote.codigo}`,
    cultivo: [a.lote.cultivo, a.lote.variedad].filter(Boolean).join(" "),
    trabajadores: a.trabajadores.map((t) => nombre(t.trabajador)),
    descripcion:
      area === null || /área trabajada/i.test(a.descripcion) ? a.descripcion : `${a.descripcion} Área trabajada: ${area} ha.`,
    insumos: [...insumos].map(([n, v]) => ({
      nombre: n,
      cantidad: `${v.cantidad.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${v.unidad}`,
    })),
    evidencias,
    evidenciaResumen,
    trazabilidad,
    validable: jefatura && a.estado !== "COMPLETADA" && !a.validadoPorId,
    editable: a.estado !== "COMPLETADA" && (jefatura || a.registradoPorId === usuario.id),
  };
}
