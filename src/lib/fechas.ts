// Fechas de la operación en hora de Lima (UTC−5, sin horario de verano).
// En la base de datos: columnas DATE como medianoche UTC y TIME como hora local.

export const ZONA_HORARIA = "America/Lima";
const OFFSET = "-05:00";
const DIA_MS = 86_400_000;

/** Fecha local de Lima en formato ISO: "2026-12-06". */
export function hoyIso(ahora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_HORARIA }).format(ahora);
}

/** Suma días a una fecha ISO. */
export function sumarDias(iso: string, dias: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10);
}

/** Fecha ISO → valor para una columna DATE. */
export function aFechaDb(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

/** Columna DATE → fecha ISO. */
export function desdeFechaDb(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** "09:40" → valor para una columna TIME. */
export function aHoraDb(hhmm: string): Date {
  return new Date(`1970-01-01T${hhmm}:00Z`);
}

/** Columna TIME → "09:40". */
export function desdeHoraDb(hora: Date): string {
  return hora.toISOString().slice(11, 16);
}

/** Inicio del día local (instante real) para filtrar columnas TIMESTAMP. */
export function inicioDelDia(iso: string): Date {
  return new Date(`${iso}T00:00:00${OFFSET}`);
}

/** Fecha ISO local y hora "HH:mm" de un instante real. */
export function partesLocales(instante: Date): { fecha: string; hora: string } {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instante);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return { fecha: `${valor("year")}-${valor("month")}-${valor("day")}`, hora: `${valor("hour")}:${valor("minute")}` };
}

/** "2026-12-06" → "06/12/2026" */
export function fechaCorta(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Lunes de la semana de una fecha ISO. */
export function lunesDeLaSemana(iso: string): string {
  const dia = new Date(`${iso}T00:00:00Z`).getUTCDay(); // 0 = domingo
  return sumarDias(iso, dia === 0 ? -6 : 1 - dia);
}

/** "Hoy, 10:42" · "Ayer, 18:30" · "12/04/2026" */
export function fechaRelativa(instante: Date, ahora = new Date()): string {
  const { fecha, hora } = partesLocales(instante);
  const hoy = hoyIso(ahora);
  if (fecha === hoy) return `Hoy, ${hora}`;
  if (fecha === sumarDias(hoy, -1)) return `Ayer, ${hora}`;
  return fechaCorta(fecha);
}
