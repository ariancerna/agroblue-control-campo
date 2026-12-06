const LOCALE = "es-PE";

/** "Sábado, 16 de mayo de 2026" (para fechas de calendario guardadas como medianoche UTC). */
export function formatLongDate(date: Date): string {
  const text = new Intl.DateTimeFormat(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Primer nombre de una persona: "María Torres" → "María". */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

/** "2026-05-16T09:40" → "16/05 · 09:40" */
export function formatDayTime(isoLocal: string): string {
  const [fecha, hora] = isoLocal.split("T");
  const [, mes, dia] = fecha.split("-");
  return `${dia}/${mes} · ${hora.slice(0, 5)}`;
}

/** Rango de fechas ISO ("2026-05-01", "2026-05-16") → "01/05 – 16/05/2026" */
export function formatDateRange(desde: string, hasta: string): string {
  const [y1, m1, d1] = desde.split("-");
  const [y2, m2, d2] = hasta.split("-");
  const inicio = y1 === y2 ? `${d1}/${m1}` : `${d1}/${m1}/${y1}`;
  return `${inicio} – ${d2}/${m2}/${y2}`;
}

/** Nombre corto de un periodo: "Mayo 2026" si cae en un solo mes, si no el rango. */
export function formatPeriodLabel(desde: string, hasta: string): string {
  if (desde.slice(0, 7) !== hasta.slice(0, 7)) return formatDateRange(desde, hasta);
  const [y, m] = desde.split("-").map(Number);
  const mes = new Intl.DateTimeFormat(LOCALE, { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
  return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ${y}`;
}

/** { cantidad: 1.5, unidad: "L" } → "1.5 L" */
export function formatQuantity(cantidad: number, unidad: string): string {
  return `${cantidad.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${unidad}`;
}
