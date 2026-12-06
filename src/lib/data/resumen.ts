import "server-only";
import { cacheLife } from "next/cache";
import { db } from "@/lib/db";
import { aFechaDb, hoyIso, lunesDeLaSemana, sumarDias } from "@/lib/fechas";

export type ResumenDelDia = {
  atenciones: number;
  insumosUsados: number;
  /** Porcentaje de atenciones completadas en los últimos 7 días. */
  cumplimiento: number;
  /** Atenciones por día de la semana actual (lunes a domingo) e índice de hoy. */
  semana: number[];
  indiceHoy: number;
};

/** Cifras generales del día (solo totales, sin datos personales). */
export async function obtenerResumenDelDia(): Promise<ResumenDelDia> {
  "use cache";
  cacheLife("minutes");

  const hoy = hoyIso();
  const lunes = lunesDeLaSemana(hoy);
  const hace7 = sumarDias(hoy, -6);

  const [atenciones, insumos, ultimos7, completadas7, porDia] = await Promise.all([
    db.atencion.count({ where: { fecha: aFechaDb(hoy) } }),
    db.consumoDetalle.findMany({
      where: { consumo: { fecha: aFechaDb(hoy) } },
      distinct: ["insumoId"],
      select: { insumoId: true },
    }),
    db.atencion.count({ where: { fecha: { gte: aFechaDb(hace7), lte: aFechaDb(hoy) } } }),
    db.atencion.count({
      where: { fecha: { gte: aFechaDb(hace7), lte: aFechaDb(hoy) }, estado: "COMPLETADA" },
    }),
    db.atencion.groupBy({
      by: ["fecha"],
      where: { fecha: { gte: aFechaDb(lunes), lte: aFechaDb(sumarDias(lunes, 6)) } },
      _count: { _all: true },
    }),
  ]);

  const semana = Array.from({ length: 7 }, (_, i) => {
    const dia = aFechaDb(sumarDias(lunes, i)).getTime();
    return porDia.find((d) => d.fecha.getTime() === dia)?._count._all ?? 0;
  });

  return {
    atenciones,
    insumosUsados: insumos.length,
    cumplimiento: ultimos7 ? Math.round((completadas7 / ultimos7) * 100) : 0,
    semana,
    indiceHoy: Math.round((Date.parse(hoy) - Date.parse(lunes)) / 86_400_000),
  };
}
