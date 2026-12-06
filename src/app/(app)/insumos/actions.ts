"use server";

import { revalidatePath } from "next/cache";
import { validarPermiso } from "@/lib/auth";
import { db } from "@/lib/db";
import { aFechaDb, hoyIso } from "@/lib/fechas";
import { ErrorDeStock, registrarConsumo } from "@/lib/servicios/consumos";

export type ResultadoConsumo =
  | { ok: false; error: string; campos?: Partial<Record<string, string>> }
  | { ok: true; codigo: string; atencion: string; stockBajo: string[] };

export type LineaConsumo = { insumoId: string; cantidad: number };

/** Registra el consumo de insumos de una atención (permisos y stock validados en el servidor). */
export async function guardarConsumo(
  datos: {
    atencion: string;
    fecha: string;
    entregadoPorId: string;
    observaciones: string;
    clienteId: string;
    origen?: "WEB" | "MOVIL";
  },
  lineas: LineaConsumo[],
): Promise<ResultadoConsumo> {
  const permiso = await validarPermiso("insumos", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };

  const campos: Record<string, string> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha)) campos.fecha = "Indica la fecha de consumo.";
  else if (datos.fecha > hoyIso()) campos.fecha = "La fecha no puede ser futura.";

  const limpias = lineas.filter((l) => l.insumoId);
  const ids = limpias.map((l) => l.insumoId);
  if (limpias.length === 0) campos.lineas = "Agrega al menos un insumo.";
  else if (new Set(ids).size !== ids.length) campos.lineas = "Cada insumo debe aparecer una sola vez.";
  else if (limpias.some((l) => !Number.isFinite(l.cantidad) || l.cantidad <= 0 || l.cantidad > 1_000_000)) {
    campos.lineas = "Indica una cantidad mayor que cero en cada insumo.";
  } else if (limpias.some((l) => Math.round(l.cantidad * 100) !== l.cantidad * 100)) {
    campos.lineas = "Usa como máximo dos decimales.";
  }

  const [atencion, almacenero] = await Promise.all([
    db.atencion.findFirst({ where: { codigo: datos.atencion, estado: { not: "BORRADOR" } }, select: { id: true, codigo: true } }),
    db.usuario.findFirst({ where: { id: datos.entregadoPorId, activo: true, rol: "ALMACEN" }, select: { id: true } }),
  ]);
  if (!atencion) campos.atencion = "Selecciona la atención a la que corresponde el consumo.";
  if (!almacenero) campos.entregadoPor = "Selecciona quién entregó los insumos.";

  if (Object.keys(campos).length) return { ok: false, error: "Revisa los campos marcados.", campos };

  const clienteId = datos.clienteId.slice(0, 64) || null;
  if (clienteId) {
    const repetido = await db.consumo.findUnique({ where: { clienteId }, select: { codigo: true } });
    if (repetido) return { ok: true, codigo: repetido.codigo, atencion: atencion!.codigo, stockBajo: [] };
  }

  try {
    const consumo = await registrarConsumo({
      atencionId: atencion!.id,
      atencionCodigo: atencion!.codigo,
      fecha: aFechaDb(datos.fecha),
      entregadoPorId: almacenero!.id,
      registradoPorId: permiso.usuario.id,
      observaciones: datos.observaciones.trim().slice(0, 300) || null,
      clienteId,
      origen: datos.origen === "MOVIL" ? "MOVIL" : "WEB",
      lineas: limpias,
    });
    revalidatePath("/", "layout");
    return { ok: true, codigo: consumo.codigo, atencion: atencion!.codigo, stockBajo: consumo.stockBajo };
  } catch (error) {
    if (error instanceof ErrorDeStock) return { ok: false, error: error.message, campos: { lineas: error.message } };
    throw error;
  }
}
