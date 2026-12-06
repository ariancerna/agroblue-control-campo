import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import {
  aFechaDb,
  desdeFechaDb,
  desdeHoraDb,
  fechaCorta,
  hoyIso,
  lunesDeLaSemana,
  partesLocales,
  sumarDias,
} from "@/lib/fechas";
import type { FiltrosReporte, Periodo } from "@/lib/reportes-url";
import { UNIDAD_CORTA } from "@/lib/unidades";

const LOCALE = "es-PE";

export type { FiltrosReporte, Periodo };

/** Variación favorable en verde; la flecha y el color dependen de si el cambio conviene. */
export type KpiReporte = { value: string; delta?: string; trend?: "up" | "down"; caption: string };

export type PuntoSerie = { label: string; tooltip: string; actual: number; anterior: number | null };

export type ColorTipoReporte = "brand" | "info" | "leaf" | "warning" | "neutral";
export type TipoReporte = { tipo: string; cantidad: number; porcentaje: number; color: ColorTipoReporte };
export type SectorReporte = { sector: string; cantidad: number };
export type InsumoReporte = {
  id: string;
  nombre: string;
  categoria: string;
  cantidad: string;
  participacion: number;
  variacion: string;
  sube: boolean;
};

const COLOR_POR_TIPO: Record<string, ColorTipoReporte> = {
  Fertilización: "brand",
  "Riego tecnificado": "info",
  "Control fitosanitario": "leaf",
  Cosecha: "warning",
};

// ---------------------------------------------------------------------
//  Fechas y etiquetas
// ---------------------------------------------------------------------

const texto = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
const esIso = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

function mes(iso: string, formato: "long" | "short"): string {
  return new Intl.DateTimeFormat(LOCALE, { month: formato, timeZone: "UTC" })
    .format(aFechaDb(iso))
    .replace(".", "")
    .toLowerCase();
}

const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const ultimoDiaDelMes = (iso: string) => sumarDias(`${sumarDias(`${iso.slice(0, 8)}01`, 32).slice(0, 8)}01`, -1);
const diasEntre = (desde: string, hasta: string) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86_400_000) + 1;

/** "16 may" */
const diaMes = (iso: string) => `${iso.slice(8)} ${mes(iso, "short")}`;
/** "Mayo 2026" */
const mesAnio = (iso: string) => `${capitalizar(mes(iso, "long"))} ${iso.slice(0, 4)}`;
/** "30 nov – 6 dic" · "1 – 7 dic" */
function rangoCorto(desde: string, hasta: string): string {
  const d1 = Number(desde.slice(8));
  const d2 = Number(hasta.slice(8));
  if (desde.slice(0, 7) === hasta.slice(0, 7)) return `${d1} – ${d2} ${mes(hasta, "short")}`;
  return `${d1} ${mes(desde, "short")} – ${d2} ${mes(hasta, "short")}`;
}
function diaSemana(iso: string): string {
  const t = new Intl.DateTimeFormat(LOCALE, { weekday: "short", timeZone: "UTC" }).format(aFechaDb(iso)).replace(".", "");
  return `${capitalizar(t)} ${Number(iso.slice(8))}`;
}

export function leerFiltrosReporte(params: Record<string, string | string[] | undefined>, hoy = hoyIso()): FiltrosReporte {
  const p = texto(params.periodo);
  const periodo: Periodo = p === "diario" || p === "semanal" ? p : "mensual";
  let ref = texto(params.ref);
  if (/^\d{4}-\d{2}$/.test(ref)) ref = `${ref}-01`;
  if (!esIso(ref) || ref > hoy) ref = hoy;
  if (periodo === "mensual") ref = `${ref.slice(0, 8)}01`;
  if (periodo === "semanal") ref = lunesDeLaSemana(ref);
  return { periodo, ref, sector: texto(params.sector).slice(0, 60), tipo: texto(params.tipo).slice(0, 60) };
}

type Rango = { desde: string; hasta: string };

/** Periodo elegido (sin pasar de hoy) y el periodo anterior de igual duración. */
function rangos(f: FiltrosReporte, hoy: string): { actual: Rango; anterior: Rango } {
  if (f.periodo === "diario") {
    return { actual: { desde: f.ref, hasta: f.ref }, anterior: { desde: sumarDias(f.ref, -1), hasta: sumarDias(f.ref, -1) } };
  }
  if (f.periodo === "semanal") {
    const hasta = [sumarDias(f.ref, 6), hoy].sort()[0];
    const desdeAnt = sumarDias(f.ref, -7);
    return { actual: { desde: f.ref, hasta }, anterior: { desde: desdeAnt, hasta: sumarDias(desdeAnt, diasEntre(f.ref, hasta) - 1) } };
  }
  const hasta = [ultimoDiaDelMes(f.ref), hoy].sort()[0];
  const desdeAnt = `${sumarDias(f.ref, -1).slice(0, 8)}01`;
  const hastaAnt = [sumarDias(desdeAnt, diasEntre(f.ref, hasta) - 1), sumarDias(f.ref, -1)].sort()[0];
  return { actual: { desde: f.ref, hasta }, anterior: { desde: desdeAnt, hasta: hastaAnt } };
}

/** Nombre del periodo para el selector y los subtítulos. */
export function etiquetaPeriodo(f: FiltrosReporte, hoy = hoyIso()): string {
  if (f.periodo === "mensual") return mesAnio(f.ref);
  if (f.periodo === "semanal") return `${rangoCorto(f.ref, sumarDias(f.ref, 6))} ${sumarDias(f.ref, 6).slice(0, 4)}`;
  return f.ref === hoy ? `Hoy, ${diaMes(f.ref)}` : fechaCorta(f.ref);
}

/** Opciones del selector de periodo: últimos 12 meses o 12 semanas (el diario usa calendario). */
export function opcionesPeriodo(periodo: Periodo, hoy = hoyIso()): { value: string; label: string }[] {
  if (periodo === "mensual") {
    const opciones: { value: string; label: string }[] = [];
    let inicio = `${hoy.slice(0, 8)}01`;
    for (let i = 0; i < 12; i++) {
      opciones.push({ value: inicio, label: mesAnio(inicio) });
      inicio = `${sumarDias(inicio, -1).slice(0, 8)}01`;
    }
    return opciones;
  }
  if (periodo === "semanal") {
    const lunes = lunesDeLaSemana(hoy);
    return Array.from({ length: 12 }, (_, i) => {
      const desde = sumarDias(lunes, -7 * i);
      return { value: desde, label: i === 0 ? `Esta semana (${rangoCorto(desde, sumarDias(desde, 6))})` : rangoCorto(desde, sumarDias(desde, 6)) };
    });
  }
  return [];
}

// ---------------------------------------------------------------------
//  Cálculos
// ---------------------------------------------------------------------

function filtroAtenciones(f: FiltrosReporte, r: Rango): Prisma.AtencionWhereInput {
  return {
    fecha: { gte: aFechaDb(r.desde), lte: aFechaDb(r.hasta) },
    estado: { not: "BORRADOR" },
    ...(f.sector ? { lote: { sector: { nombre: f.sector } } } : {}),
    ...(f.tipo ? { tipo: { nombre: f.tipo } } : {}),
  };
}

const numero = (n: number, decimales = 2) => n.toLocaleString("en-US", { maximumFractionDigits: decimales });

function porcentaje(actual: number, anterior: number): { delta?: string; sube: boolean } {
  if (anterior === 0) return actual > 0 ? { delta: "Nuevo", sube: true } : { sube: true };
  const pct = Math.round(((actual - anterior) / anterior) * 100);
  return { delta: `${pct >= 0 ? "+" : "−"}${Math.abs(pct)}%`, sube: pct >= 0 };
}

/** Kilos y litros consumidos como peso: "1.24 t" o "420 kg". */
function peso(kg: number): string {
  return kg >= 1000 ? `${numero(kg / 1000)} t` : `${numero(kg, 1)} kg`;
}

type FilaAtencion = { fecha: Date; horaInicio: Date; horaFin: Date | null; estado: string; tipo: { nombre: string }; lote: { sector: { nombre: string } } };

const seleccionAtencion = {
  fecha: true,
  horaInicio: true,
  horaFin: true,
  estado: true,
  tipo: { select: { nombre: true } },
  lote: { select: { sector: { select: { nombre: true } } } },
} as const;

function resumen(filas: FilaAtencion[]) {
  const total = filas.length;
  const completadas = filas.filter((a) => a.estado === "COMPLETADA").length;
  const duraciones = filas
    .filter((a) => a.horaFin)
    .map((a) => (a.horaFin!.getTime() - a.horaInicio.getTime()) / 3_600_000)
    .filter((h) => h > 0);
  const horas = duraciones.length ? duraciones.reduce((s, h) => s + h, 0) / duraciones.length : null;
  return { total, cumplimiento: total ? Math.round((completadas / total) * 100) : null, horas };
}

const HORA_INICIO = 5;
const HORA_FIN = 19;

function serie(f: FiltrosReporte, actual: Rango, anterior: Rango, filasAct: FilaAtencion[], filasAnt: FilaAtencion[], hoy: string): PuntoSerie[] {
  if (f.periodo === "diario") {
    const horaDe = (a: FilaAtencion) => Math.min(HORA_FIN, Math.max(HORA_INICIO, Number(desdeHoraDb(a.horaInicio).slice(0, 2))));
    const ahora = Number(partesLocales(new Date()).hora.slice(0, 2));
    const ultima = actual.desde === hoy ? Math.min(HORA_FIN, Math.max(HORA_INICIO, ahora)) : HORA_FIN;
    return Array.from({ length: ultima - HORA_INICIO + 1 }, (_, i) => {
      const h = HORA_INICIO + i;
      const hh = String(h).padStart(2, "0");
      const n = filasAct.filter((a) => horaDe(a) === h).length;
      return { label: `${hh} h`, tooltip: `${hh}:00 – ${hh}:59`, actual: n, anterior: filasAnt.filter((a) => horaDe(a) === h).length };
    });
  }
  const contar = (filas: FilaAtencion[]) => {
    const m = new Map<string, number>();
    for (const a of filas) m.set(desdeFechaDb(a.fecha), (m.get(desdeFechaDb(a.fecha)) ?? 0) + 1);
    return m;
  };
  const act = contar(filasAct);
  const ant = contar(filasAnt);
  const dias = diasEntre(actual.desde, actual.hasta);
  const diasAnt = diasEntre(anterior.desde, anterior.hasta);
  return Array.from({ length: dias }, (_, i) => {
    const dia = sumarDias(actual.desde, i);
    const n = act.get(dia) ?? 0;
    return {
      label: f.periodo === "semanal" ? diaSemana(dia) : i === 0 || i === dias - 1 ? diaMes(dia) : dia.slice(8),
      tooltip: diaMes(dia),
      actual: n,
      anterior: i < diasAnt ? (ant.get(sumarDias(anterior.desde, i)) ?? 0) : null,
    };
  });
}

/** Todo lo que muestra la pantalla de reportes para los filtros indicados. */
export async function obtenerReporte(f: FiltrosReporte) {
  const ahora = new Date();
  const hoy = hoyIso(ahora);
  const { actual, anterior } = rangos(f, hoy);

  const filtroConsumo = (r: Rango): Prisma.ConsumoDetalleWhereInput => ({
    consumo: {
      fecha: { gte: aFechaDb(r.desde), lte: aFechaDb(r.hasta) },
      atencion: {
        estado: { not: "BORRADOR" },
        ...(f.sector ? { lote: { sector: { nombre: f.sector } } } : {}),
        ...(f.tipo ? { tipo: { nombre: f.tipo } } : {}),
      },
    },
  });

  const [filasAct, filasAnt, consumoAct, consumoAnt, sectores, tipos] = await Promise.all([
    db.atencion.findMany({ where: filtroAtenciones(f, actual), select: seleccionAtencion }),
    db.atencion.findMany({ where: filtroAtenciones(f, anterior), select: seleccionAtencion }),
    db.consumoDetalle.groupBy({ by: ["insumoId"], where: filtroConsumo(actual), _sum: { cantidad: true } }),
    db.consumoDetalle.groupBy({ by: ["insumoId"], where: filtroConsumo(anterior), _sum: { cantidad: true } }),
    db.sector.findMany({ orderBy: { nombre: "asc" }, select: { nombre: true } }),
    db.tipoAtencion.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, select: { nombre: true } }),
  ]);

  const insumos = await db.insumo.findMany({
    where: { id: { in: [...new Set([...consumoAct, ...consumoAnt].map((c) => c.insumoId))] } },
    select: { id: true, nombre: true, unidad: true, categoria: { select: { nombre: true } } },
  });
  const insumoPorId = new Map(insumos.map((i) => [i.id, i]));

  // KPIs contra el periodo anterior.
  const ra = resumen(filasAct);
  const rp = resumen(filasAnt);
  const comparado =
    f.periodo === "mensual" ? `vs. ${mes(anterior.desde, "long")}` : f.periodo === "semanal" ? "vs. sem. anterior" : "vs. día anterior";

  const vTotal = porcentaje(ra.total, rp.total);
  const kgAct = consumoAct.reduce((s, c) => {
    const i = insumoPorId.get(c.insumoId);
    return i && (i.unidad === "KG" || i.unidad === "L") ? s + Number(c._sum.cantidad ?? 0) : s;
  }, 0);
  const kgAnt = consumoAnt.reduce((s, c) => {
    const i = insumoPorId.get(c.insumoId);
    return i && (i.unidad === "KG" || i.unidad === "L") ? s + Number(c._sum.cantidad ?? 0) : s;
  }, 0);
  const vKg = porcentaje(kgAct, kgAnt);

  const pts = ra.cumplimiento !== null && rp.cumplimiento !== null ? ra.cumplimiento - rp.cumplimiento : null;
  const difHoras = ra.horas !== null && rp.horas !== null ? Math.round((ra.horas - rp.horas) * 10) / 10 : null;

  const kpis: Record<"total" | "cumplimiento" | "insumos" | "tiempo", KpiReporte> = {
    total: { value: numero(ra.total, 0), delta: vTotal.delta, trend: ra.total >= rp.total ? "up" : "down", caption: comparado },
    cumplimiento: {
      value: ra.cumplimiento === null ? "—" : `${ra.cumplimiento}%`,
      delta: pts === null ? undefined : `${pts >= 0 ? "+" : "−"}${Math.abs(pts)} pts`,
      trend: (pts ?? 0) >= 0 ? "up" : "down",
      caption: comparado,
    },
    // Consumir menos insumos o tardar menos por atención es una mejora.
    insumos: { value: peso(kgAct), delta: vKg.delta, trend: kgAnt > 0 && kgAct > kgAnt ? "down" : "up", caption: comparado },
    tiempo: {
      value: ra.horas === null ? "—" : `${numero(ra.horas, 1)} h`,
      delta: difHoras === null ? undefined : `${difHoras > 0 ? "+" : difHoras < 0 ? "−" : ""}${numero(Math.abs(difHoras), 1)} h`,
      trend: (difHoras ?? 0) > 0 ? "down" : "up",
      caption: comparado,
    },
  };

  // Distribución por tipo.
  const porTipo = new Map<string, number>();
  for (const a of filasAct) porTipo.set(a.tipo.nombre, (porTipo.get(a.tipo.nombre) ?? 0) + 1);
  const distribucion: TipoReporte[] = [...porTipo]
    .map(([tipo, cantidad]) => ({
      tipo,
      cantidad,
      porcentaje: ra.total ? Math.round((cantidad / ra.total) * 100) : 0,
      color: COLOR_POR_TIPO[tipo] ?? "neutral",
    }))
    .sort((a, b) => b.cantidad - a.cantidad);

  // Atenciones por sector (todos los sectores, aunque no tengan registros).
  const porSector = new Map<string, number>();
  for (const a of filasAct) porSector.set(a.lote.sector.nombre, (porSector.get(a.lote.sector.nombre) ?? 0) + 1);
  const sectoresReporte: SectorReporte[] = sectores.map((s) => ({ sector: s.nombre, cantidad: porSector.get(s.nombre) ?? 0 }));

  // Consumo por insumo, de mayor a menor.
  const anteriorPorInsumo = new Map(consumoAnt.map((c) => [c.insumoId, Number(c._sum.cantidad ?? 0)]));
  const totalCantidad = consumoAct.reduce((s, c) => s + Number(c._sum.cantidad ?? 0), 0);
  const consumo: InsumoReporte[] = consumoAct
    .map((c) => ({ c, cantidad: Number(c._sum.cantidad ?? 0), insumo: insumoPorId.get(c.insumoId) }))
    .filter((x) => x.insumo && x.cantidad > 0)
    .sort((a, b) => b.cantidad - a.cantidad)
    .map(({ c, cantidad, insumo }) => {
      const v = porcentaje(cantidad, anteriorPorInsumo.get(c.insumoId) ?? 0);
      return {
        id: c.insumoId,
        nombre: insumo!.nombre,
        categoria: insumo!.categoria.nombre,
        cantidad: `${numero(cantidad)} ${UNIDAD_CORTA[insumo!.unidad]}`,
        participacion: totalCantidad ? Math.round((cantidad / totalCantidad) * 100) : 0,
        variacion: v.delta ?? "0%",
        sube: v.sube,
      };
    });

  const nombrePeriodo = etiquetaPeriodo(f, hoy);
  const leyendas =
    f.periodo === "mensual"
      ? { actual: mesAnio(actual.desde), anterior: mesAnio(anterior.desde) }
      : f.periodo === "semanal"
        ? { actual: rangoCorto(actual.desde, sumarDias(actual.desde, 6)), anterior: rangoCorto(anterior.desde, sumarDias(anterior.desde, 6)) }
        : { actual: diaMes(actual.desde), anterior: diaMes(anterior.desde) };

  const { fecha, hora } = partesLocales(ahora);
  const [h, m] = hora.split(":").map(Number);
  const hora12 = `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;

  return {
    rango: actual,
    periodo: nombrePeriodo,
    kpis,
    grafico: {
      titulo: f.periodo === "diario" ? "Atenciones por hora" : "Atenciones por día",
      descripcion:
        f.periodo === "mensual"
          ? `${nombrePeriodo} · comparado con ${mes(anterior.desde, "long")}`
          : f.periodo === "semanal"
            ? `${leyendas.actual} · comparado con la semana anterior`
            : `${fechaCorta(actual.desde)} · comparado con el día anterior`,
      leyendas,
      puntos: serie(f, actual, anterior, filasAct, filasAnt, hoy),
    },
    tipos: {
      total: ra.total,
      descripcion:
        f.periodo === "mensual"
          ? `${numero(ra.total, 0)} atenciones en ${mes(actual.desde, "long")}`
          : f.periodo === "semanal"
            ? `${numero(ra.total, 0)} atenciones en la semana`
            : `${numero(ra.total, 0)} atenciones el ${fechaCorta(actual.desde).slice(0, 5)}`,
      items: distribucion,
    },
    sectores: sectoresReporte,
    consumo,
    catalogos: { sectores: sectores.map((s) => s.nombre), tipos: tipos.map((t) => t.nombre) },
    actualizado: `Datos actualizados al ${fechaCorta(fecha)} · ${hora12} · Fuente: registros de campo y almacén`,
    hoy,
  };
}

export type Reporte = Awaited<ReturnType<typeof obtenerReporte>>;
