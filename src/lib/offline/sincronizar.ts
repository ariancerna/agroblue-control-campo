"use client";

import { confirmarEvidencias, confirmarSincronizacion, guardarAtencion } from "@/app/(app)/atenciones/actions";
import { guardarConsumo } from "@/app/(app)/insumos/actions";
import { subirArchivo } from "@/lib/supabase/subir";
import { borrarEnvio, guardarEnvio, listarEnvios, obtenerEnvio, type EnvioPendiente } from "./cola";

export type ResultadoSincronizacion = {
  enviados: number;
  conError: number;
  /** Registros que pasaron a "por revisar" en esta sincronización. */
  nuevosErrores: number;
  pendientes: number;
};

const ESPERA_MINIMA_MS = 15_000;
const ESPERA_MAXIMA_MS = 10 * 60_000;
const SIN_SENAL = "Sin conexión con el servidor. Se reintentará automáticamente.";

/** Un error del servidor que la persona debe revisar (datos no válidos, stock insuficiente…). */
class ErrorDeDatos extends Error {}

let enCurso: Promise<ResultadoSincronizacion> | null = null;

/**
 * Envía al servidor los registros guardados en el equipo por este usuario.
 * Nunca hay dos sincronizaciones a la vez, tampoco entre pestañas.
 */
export function sincronizarPendientes(usuarioId: string, opciones?: { forzar?: boolean }): Promise<ResultadoSincronizacion> {
  enCurso ??= (async () => {
    try {
      const tarea = () => sincronizar(usuarioId, opciones?.forzar ?? false);
      if (navigator.locks) return await navigator.locks.request("agroblue-sincronizacion", tarea);
      return await tarea();
    } finally {
      enCurso = null;
    }
  })();
  return enCurso;
}

async function sincronizar(usuarioId: string, forzar: boolean): Promise<ResultadoSincronizacion> {
  const resultado: ResultadoSincronizacion = { enviados: 0, conError: 0, nuevosErrores: 0, pendientes: 0 };
  const envios = (await listarEnvios()).filter((e) => e.usuarioId === usuarioId);

  for (const { id } of envios) {
    // Se relee: otra pestaña pudo enviarlo o descartarlo mientras tanto.
    const envio = await obtenerEnvio(id);
    if (!envio) continue;
    if (envio.estado === "error" && !forzar) {
      resultado.conError++;
      continue;
    }
    if (!forzar && envio.proximoIntento > Date.now()) {
      resultado.pendientes++;
      continue;
    }

    const estado = await enviar(envio);
    if (estado === "enviado") resultado.enviados++;
    else if (estado === "error") {
      resultado.conError++;
      resultado.nuevosErrores++;
    }
    else {
      resultado.pendientes++;
      // Sin señal: no tiene sentido intentar con los demás ahora.
      if (!navigator.onLine) break;
    }
  }
  return resultado;
}

async function enviar(envio: EnvioPendiente): Promise<"enviado" | "error" | "pendiente"> {
  await guardarEnvio({ ...envio, estado: "enviando" });
  try {
    // 1 · La atención (y las URL para subir sus fotos). Reenviarla con el mismo clienteId no la duplica.
    if (!envio.creada || envio.fotos.length) {
      const fd = new FormData();
      fd.set("accion", "registrar");
      fd.set("origen", "MOVIL");
      fd.set("clienteId", envio.id);
      if (envio.sinConexion) fd.set("sinConexion", "1");
      fd.set("fecha", envio.atencion.fecha);
      fd.set("hora", envio.atencion.hora);
      fd.set("tipoId", envio.atencion.tipoId);
      fd.set("loteId", envio.atencion.loteId);
      fd.set("responsableId", envio.atencion.responsableId);
      fd.set("descripcion", envio.atencion.descripcion);

      const r = await guardarAtencion(
        fd,
        envio.fotos.map((f) => ({ nombre: f.nombre, tipo: f.tipo, tamano: f.tamano })),
      );
      if (!r.ok) {
        if (r.campos && Object.keys(r.campos).length) throw new ErrorDeDatos(detalleDeCampos(r.error, r.campos));
        throw new Error(r.error);
      }
      envio = { ...envio, creada: { id: r.atencionId, codigo: r.codigo } };
      await guardarEnvio(envio);

      // 2 · Las fotos, directo a Storage; luego se registran en la base de datos.
      if (r.subidas.length) {
        const subidas = await Promise.all(
          r.subidas.map(async (s, i) => {
            const foto = envio.fotos[i];
            const archivo = new File([foto.blob], foto.nombre, { type: foto.tipo });
            return (await subirArchivo(s, archivo)) ? { subida: s, foto } : null;
          }),
        );
        const ok = subidas.filter((s) => s !== null);
        if (ok.length) {
          const confirmadas = await confirmarEvidencias(
            r.atencionId,
            ok.map((s) => s.subida),
          );
          if (!confirmadas.ok) throw new Error(confirmadas.error ?? "No se pudieron registrar las fotos.");
          const subidasIds = new Set(ok.map((s) => s.foto.id));
          envio = { ...envio, fotos: envio.fotos.filter((f) => !subidasIds.has(f.id)) };
          await guardarEnvio(envio);
        }
        if (envio.fotos.length) throw new Error("Algunas fotos no se pudieron subir.");
      }
    }

    // 3 · Los insumos usados, vinculados a la atención.
    if (envio.consumo && !envio.consumoCodigo && envio.creada) {
      const r = await guardarConsumo(
        {
          atencion: envio.creada.codigo,
          fecha: envio.atencion.fecha,
          entregadoPorId: envio.consumo.entregadoPorId,
          observaciones: "",
          clienteId: envio.consumo.clienteId,
          origen: "MOVIL",
        },
        envio.consumo.lineas,
      );
      if (!r.ok) {
        if (r.campos && Object.keys(r.campos).length) throw new ErrorDeDatos(detalleDeCampos(r.error, r.campos));
        throw new Error(r.error);
      }
      envio = { ...envio, consumoCodigo: r.codigo };
      await guardarEnvio(envio);
    }

    if (envio.sinConexion && envio.creada) await confirmarSincronizacion(envio.creada.id);
    await borrarEnvio(envio.id);
    return "enviado";
  } catch (error) {
    if (error instanceof ErrorDeDatos) {
      await guardarEnvio({ ...envio, estado: "error", error: error.message });
      return "error";
    }
    // Sin señal o falla temporal del servidor: se reintenta con esperas crecientes.
    const intentos = envio.intentos + 1;
    const espera = Math.min(ESPERA_MAXIMA_MS, ESPERA_MINIMA_MS * 2 ** (intentos - 1));
    const motivo = !navigator.onLine || error instanceof TypeError ? SIN_SENAL : mensajeDe(error);
    await guardarEnvio({ ...envio, estado: "pendiente", intentos, proximoIntento: Date.now() + espera, error: motivo });
    return "pendiente";
  }
}

/** Descarta un envío. Si la atención ya llegó al servidor, se da por terminada su sincronización. */
export async function descartarEnvio(envio: EnvioPendiente) {
  await borrarEnvio(envio.id);
  if (envio.sinConexion && envio.creada && navigator.onLine) {
    await confirmarSincronizacion(envio.creada.id).catch(() => {});
  }
}

/** Vuelve a poner en la cola un envío con error, para intentarlo de nuevo de inmediato. */
export async function reintentarEnvio(envio: EnvioPendiente) {
  await guardarEnvio({ ...envio, estado: "pendiente", proximoIntento: 0, error: null });
}

const NOMBRE_CAMPO: Record<string, string> = {
  fecha: "Fecha",
  hora: "Hora",
  tipo: "Labor",
  lote: "Lote",
  responsable: "Responsable",
  descripcion: "Descripción",
  evidencias: "Fotos",
  lineas: "Insumos",
  entregadoPor: "Entregado por",
  atencion: "Atención",
};

function detalleDeCampos(error: string, campos: Partial<Record<string, string>>) {
  const detalle = Object.entries(campos)
    .filter(([, v]) => v)
    .map(([k, v]) => `${NOMBRE_CAMPO[k] ?? k}: ${v}`)
    .join(" · ");
  return detalle || error;
}

function mensajeDe(error: unknown) {
  return error instanceof Error && error.message && error.message.length < 160 ? error.message : SIN_SENAL;
}
