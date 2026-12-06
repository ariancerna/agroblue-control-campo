import type { NextRequest } from "next/server";
import { auditar, validarPermiso } from "@/lib/auth";
import { aCsv, respuestaCsv } from "@/lib/csv";
import { leerFiltrosReporte, obtenerReporte } from "@/lib/data/reportes";

/** Reporte en CSV (se abre en Excel): indicadores, serie, tipos, sectores e insumos. */
export async function GET(request: NextRequest) {
  const permiso = await validarPermiso("reportes", "lectura");
  if (!permiso.ok) return new Response(permiso.error, { status: 403 });

  const filtros = leerFiltrosReporte(Object.fromEntries(request.nextUrl.searchParams));
  const r = await obtenerReporte(filtros);

  const filas: (string | number)[][] = [
    ["Periodo", r.periodo, ""],
    ["Sector", filtros.sector || "Todos los sectores", ""],
    ["Tipo de atención", filtros.tipo || "Todos los tipos", ""],
    [],
    ["Indicador", "Valor", "Variación"],
    ["Total de atenciones", r.kpis.total.value, `${r.kpis.total.delta ?? ""} ${r.kpis.total.caption}`.trim()],
    ["Cumplimiento del plan", r.kpis.cumplimiento.value, `${r.kpis.cumplimiento.delta ?? ""} ${r.kpis.cumplimiento.caption}`.trim()],
    ["Insumos consumidos", r.kpis.insumos.value, `${r.kpis.insumos.delta ?? ""} ${r.kpis.insumos.caption}`.trim()],
    ["Tiempo prom. por atención", r.kpis.tiempo.value, `${r.kpis.tiempo.delta ?? ""} ${r.kpis.tiempo.caption}`.trim()],
    [],
    [r.grafico.titulo, r.grafico.leyendas.actual, r.grafico.leyendas.anterior],
    ...r.grafico.puntos.map((p) => [p.tooltip, p.actual, p.anterior ?? ""]),
    [],
    ["Tipo de atención", "Atenciones", "Participación"],
    ...r.tipos.items.map((t) => [t.tipo, t.cantidad, `${t.porcentaje}%`]),
    [],
    ["Sector", "Atenciones", ""],
    ...r.sectores.map((s) => [s.sector, s.cantidad, ""]),
    [],
    ["Insumo", "Categoría", "Cantidad", "Participación", "Variación"],
    ...r.consumo.map((i) => [i.nombre, i.categoria, i.cantidad, `${i.participacion}%`, i.variacion]),
    [],
    [r.actualizado],
  ];

  await auditar(permiso.usuario.id, "EXPORTAR", "reporte", undefined, { ...filtros });

  const [encabezado, ...resto] = [["Reporte de operación · AgroBlue"], ...filas];
  const sufijo = filtros.periodo === "mensual" ? filtros.ref.slice(0, 7) : filtros.ref;
  return respuestaCsv(`reporte_${filtros.periodo}_${sufijo}.csv`, aCsv(encabezado.map(String), resto));
}
