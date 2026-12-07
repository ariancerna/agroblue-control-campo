import "server-only";
import type { EstadoAtencion, TipoNotificacion } from "@/generated/prisma/enums";
import type { UsuarioSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { urlFotoPerfil } from "@/lib/perfil";
import {
  aFechaDb,
  desdeFechaDb,
  desdeHoraDb,
  hoyIso,
  partesLocales,
  sumarDias,
} from "@/lib/fechas";

const LOCALE = "es-PE";

export type Tendencia = { delta?: string; trend?: "up" | "down" };
export type Kpi = Tendencia & { value: number; caption: string };

export type SerieGrafico = {
  titulo: string;
  descripcion: string;
  total: number;
  delta: string;
  trend: "up" | "down";
  barras: { label: string; value: number }[];
};

export type ColorTipo = "brand" | "info" | "leaf" | "warning" | "muted";
export type TipoDistribucion = { tipo: string; cantidad: number; porcentaje: number; color: ColorTipo };

export type AtencionReciente = {
  codigo: string;
  tipo: string;
  ubicacion: string;
  hora: string;
  responsable: string;
  responsableFoto: string | null;
  estado: EstadoAtencion;
};

export type TipoAlerta = "stock" | "ticket" | "pendiente" | "respaldo";
export type Alerta = { id: string; tipo: TipoAlerta; titulo: string; detalle: string; hace: string; enlace: string | null };

/** Color fijo por tipo de atención; los tipos nuevos usan el tono neutro. */
const COLOR_POR_TIPO: Record<string, ColorTipo> = {
  Fertilización: "brand",
  "Riego tecnificado": "info",
  "Control fitosanitario": "leaf",
  Cosecha: "warning",
};

const ALERTA_POR_NOTIFICACION: Record<TipoNotificacion, TipoAlerta> = {
  STOCK_BAJO: "stock",
  TICKET: "ticket",
  ATENCION_PENDIENTE: "pendiente",
  RESPALDO: "respaldo",
  SISTEMA: "respaldo",
};

function nombreMes(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(LOCALE, { month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .toLowerCase();
}

function diaSemanaCorto(iso: string): string {
  const texto = new Intl.DateTimeFormat(LOCALE, { weekday: "short", timeZone: "UTC" })
    .format(aFechaDb(iso))
    .replace(".", "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "10 – 16 de mayo" · "28 de noviembre – 4 de diciembre" */
function rangoDeDias(desde: string, hasta: string): string {
  const d1 = Number(desde.slice(8));
  const d2 = Number(hasta.slice(8));
  if (desde.slice(0, 7) === hasta.slice(0, 7)) return `${d1} – ${d2} de ${nombreMes(hasta)}`;
  return `${d1} de ${nombreMes(desde)} – ${d2} de ${nombreMes(hasta)}`;
}

/** Variación porcentual con signo: "+12%", "−8%". */
function variacion(actual: number, anterior: number): Tendencia {
  if (anterior === 0) return actual > 0 ? { delta: "Nuevo", trend: "up" } : {};
  const pct = Math.round(((actual - anterior) / anterior) * 100);
  return { delta: `${pct >= 0 ? "+" : "−"}${Math.abs(pct)}%`, trend: pct >= 0 ? "up" : "down" };
}

/** Diferencia absoluta con signo: "+3", "−2". */
function diferencia(actual: number, anterior: number): Tendencia {
  const d = actual - anterior;
  return { delta: `${d >= 0 ? "+" : "−"}${Math.abs(d)}`, trend: d >= 0 ? "up" : "down" };
}

/** "15 min" · "2 h" · "03:00" (hoy) · "05/12" */
function haceCuanto(instante: Date, ahora: Date): string {
  const minutos = Math.max(0, Math.round((ahora.getTime() - instante.getTime()) / 60_000));
  if (minutos < 60) return `${Math.max(1, minutos)} min`;
  if (minutos < 6 * 60) return `${Math.round(minutos / 60)} h`;
  const { fecha, hora } = partesLocales(instante);
  if (fecha === hoyIso(ahora)) return hora;
  return `${fecha.slice(8)}/${fecha.slice(5, 7)}`;
}

async function contarAtenciones(desde: string, hasta: string) {
  return db.atencion.count({ where: { fecha: { gte: aFechaDb(desde), lte: aFechaDb(hasta) }, estado: { not: "BORRADOR" } } });
}

async function insumosDistintos(fecha: string) {
  const filas = await db.consumoDetalle.findMany({
    where: { consumo: { fecha: aFechaDb(fecha) } },
    distinct: ["insumoId"],
    select: { insumoId: true },
  });
  return filas.length;
}

async function porDia(desde: string, hasta: string) {
  const filas = await db.atencion.groupBy({
    by: ["fecha"],
    where: { fecha: { gte: aFechaDb(desde), lte: aFechaDb(hasta) }, estado: { not: "BORRADOR" } },
    _count: { _all: true },
  });
  return new Map(filas.map((f) => [desdeFechaDb(f.fecha), f._count._all]));
}

/** Datos del panel general, calculados en la petición para el usuario de la sesión. */
export async function obtenerPanel(usuario: UsuarioSesion) {
  const ahora = new Date();
  const hoy = hoyIso(ahora);
  const ayer = sumarDias(hoy, -1);
  const inicioMes = `${hoy.slice(0, 8)}01`;
  const diaDelMes = Number(hoy.slice(8));
  const inicioMesAnterior = `${sumarDias(inicioMes, -1).slice(0, 8)}01`;
  const finComparableMesAnterior = (() => {
    // Mismo número de días del mes anterior (sin pasarse de su último día).
    const ultimo = sumarDias(inicioMes, -1);
    const candidato = sumarDias(inicioMesAnterior, diaDelMes - 1);
    return candidato > ultimo ? ultimo : candidato;
  })();
  const hace6 = sumarDias(hoy, -6);

  const [
    atencionesHoy,
    atencionesAyer,
    atencionesMes,
    atencionesMesAnterior,
    insumosHoy,
    insumosAyer,
    stockBajo,
    dias14,
    horasHoy,
    tipos,
    recientes,
    notificaciones,
    noLeidas,
  ] = await Promise.all([
    contarAtenciones(hoy, hoy),
    contarAtenciones(ayer, ayer),
    contarAtenciones(inicioMes, hoy),
    contarAtenciones(inicioMesAnterior, finComparableMesAnterior),
    insumosDistintos(hoy),
    insumosDistintos(ayer),
    db.insumo.count({ where: { activo: true, stockActual: { lt: db.insumo.fields.stockMinimo } } }),
    porDia(sumarDias(hoy, -13), hoy),
    db.atencion.findMany({
      where: { fecha: aFechaDb(hoy), estado: { not: "BORRADOR" } },
      select: { horaInicio: true },
    }),
    db.atencion.groupBy({
      by: ["tipoId"],
      where: { fecha: { gte: aFechaDb(inicioMes), lte: aFechaDb(hoy) }, estado: { not: "BORRADOR" } },
      _count: { _all: true },
    }),
    db.atencion.findMany({
      where: { fecha: aFechaDb(hoy), estado: { not: "BORRADOR" } },
      orderBy: [{ horaInicio: "desc" }, { codigo: "desc" }],
      take: 4,
      select: {
        codigo: true,
        horaInicio: true,
        estado: true,
        tipo: { select: { nombre: true } },
        lote: { select: { codigo: true, sector: { select: { nombre: true } } } },
        responsable: { select: { id: true, nombres: true, apellidos: true, fotoPath: true } },
      },
    }),
    db.notificacion.findMany({
      where: { usuarioId: usuario.id },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    db.notificacion.count({ where: { usuarioId: usuario.id, leida: false } }),
  ]);

  // Semana: últimos 7 días contra los 7 anteriores.
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(hace6, i));
  const totalSemana = semana.reduce((s, d) => s + (dias14.get(d) ?? 0), 0);
  const totalSemanaAnterior = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, -13 + i)).reduce(
    (s, d) => s + (dias14.get(d) ?? 0),
    0,
  );
  const vSemana = variacion(totalSemana, totalSemanaAnterior);
  const vDia = variacion(atencionesHoy, atencionesAyer);
  const vMes = variacion(atencionesMes, atencionesMesAnterior);

  // Día: tramos de dos horas de la jornada (06:00 a 20:00).
  const tramos = Array.from({ length: 7 }, (_, i) => 6 + i * 2);
  const barrasDia = tramos.map((h) => ({
    label: `${String(h).padStart(2, "0")} h`,
    value: horasHoy.filter((a) => {
      const hora = Number(desdeHoraDb(a.horaInicio).slice(0, 2));
      return h === 6 ? hora < 8 : h === 18 ? hora >= 18 : hora >= h && hora < h + 2;
    }).length,
  }));

  // Mes: semanas del mes en curso (1–7, 8–14, …).
  const mesPorDia = await porDia(inicioMes, hoy);
  const semanasMes = Math.ceil(diaDelMes / 7);
  const barrasMes = Array.from({ length: semanasMes }, (_, s) => {
    let total = 0;
    for (let d = s * 7; d < Math.min(diaDelMes, s * 7 + 7); d++) total += mesPorDia.get(sumarDias(inicioMes, d)) ?? 0;
    return { label: `Sem ${s + 1}`, value: total };
  });

  const graficos: Record<"dia" | "semana" | "mes", SerieGrafico> = {
    dia: {
      titulo: "Atenciones del día",
      descripcion: "Hoy · atenciones registradas por hora",
      total: atencionesHoy,
      delta: `${vDia.delta ?? "0%"} vs. ayer`,
      trend: vDia.trend ?? "up",
      barras: barrasDia,
    },
    semana: {
      titulo: "Atenciones de la semana",
      descripcion: `${rangoDeDias(hace6, hoy)} · atenciones registradas por día`,
      total: totalSemana,
      delta: `${vSemana.delta ?? "0%"} vs. semana anterior`,
      trend: vSemana.trend ?? "up",
      barras: semana.map((d) => ({ label: diaSemanaCorto(d), value: dias14.get(d) ?? 0 })),
    },
    mes: {
      titulo: "Atenciones del mes",
      descripcion: `${capitalizar(nombreMes(hoy))} · atenciones registradas por semana`,
      total: atencionesMes,
      delta: `${vMes.delta ?? "0%"} vs. ${nombreMes(inicioMesAnterior)}`,
      trend: vMes.trend ?? "up",
      barras: barrasMes,
    },
  };

  // Distribución por tipo en el mes.
  const nombresTipo = new Map(
    (await db.tipoAtencion.findMany({ select: { id: true, nombre: true } })).map((t) => [t.id, t.nombre]),
  );
  const totalTipos = tipos.reduce((s, t) => s + t._count._all, 0);
  const distribucion: TipoDistribucion[] = tipos
    .map((t) => {
      const tipo = nombresTipo.get(t.tipoId) ?? "Otro";
      return {
        tipo,
        cantidad: t._count._all,
        porcentaje: totalTipos ? Math.round((t._count._all / totalTipos) * 100) : 0,
        color: COLOR_POR_TIPO[tipo] ?? "muted",
      };
    })
    .sort((a, b) => b.cantidad - a.cantidad);

  return {
    fecha: aFechaDb(hoy),
    kpis: {
      atencionesDia: { value: atencionesHoy, caption: "vs. ayer", ...vDia } satisfies Kpi,
      atencionesMes: { value: atencionesMes, caption: `vs. ${nombreMes(inicioMesAnterior)}`, ...vMes } satisfies Kpi,
      insumosHoy: { value: insumosHoy, caption: "tipos distintos", ...diferencia(insumosHoy, insumosAyer) } satisfies Kpi,
      stockBajo: { value: stockBajo, caption: "requieren reposición" } satisfies Kpi,
    },
    graficos,
    distribucion,
    mesDistribucion: nombreMes(hoy),
    recientes: recientes.map(
      (a): AtencionReciente => ({
        codigo: a.codigo,
        tipo: a.tipo.nombre,
        ubicacion: `${a.lote.sector.nombre} · ${a.lote.codigo}`,
        hora: desdeHoraDb(a.horaInicio),
        responsable: `${a.responsable.nombres} ${a.responsable.apellidos}`,
        responsableFoto: urlFotoPerfil(a.responsable),
        estado: a.estado,
      }),
    ),
    alertas: notificaciones.map(
      (n): Alerta => ({
        id: n.id,
        tipo: ALERTA_POR_NOTIFICACION[n.tipo],
        titulo: n.titulo,
        detalle: n.mensaje,
        hace: haceCuanto(n.createdAt, ahora),
        enlace: n.enlace,
      }),
    ),
    alertasNuevas: noLeidas,
    inicioMes,
    hoy,
  };
}

function capitalizar(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
