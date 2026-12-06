export type Periodo = "diario" | "semanal" | "mensual";

export const PERIODOS: { value: Periodo; label: string }[] = [
  { value: "diario", label: "Diario" },
  { value: "semanal", label: "Semanal" },
  { value: "mensual", label: "Mensual" },
];

export type FiltrosReporte = {
  periodo: Periodo;
  /** Fecha de referencia ISO: el día, el lunes de la semana o el primer día del mes. */
  ref: string;
  sector: string;
  tipo: string;
};

/** Ruta con los filtros del reporte; omite los valores por defecto. */
export function urlReporte(ruta: string, f: FiltrosReporte, hoy: string): string {
  const params = new URLSearchParams();
  if (f.periodo !== "mensual") params.set("periodo", f.periodo);
  const refPorDefecto = f.periodo === "mensual" ? `${hoy.slice(0, 8)}01` : f.periodo === "diario" ? hoy : "";
  if (f.ref && f.ref !== refPorDefecto) params.set("ref", f.ref);
  if (f.sector) params.set("sector", f.sector);
  if (f.tipo) params.set("tipo", f.tipo);
  const q = params.toString();
  return q ? `${ruta}?${q}` : ruta;
}
