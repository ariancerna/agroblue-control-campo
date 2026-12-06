import "server-only";
import type { EstadoSolicitud, TipoMovimiento, UnidadMedida } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { fechaCorta, hoyIso, inicioDelDia, partesLocales, sumarDias } from "@/lib/fechas";
import { UNIDAD_CORTA } from "@/lib/unidades";

export type NivelStock = "critico" | "bajo" | "disponible";

/** Crítico: la mitad del mínimo o menos · Bajo: por debajo del mínimo · Disponible: el resto. */
export function nivelDeStock(actual: number, minimo: number): NivelStock {
  if (actual <= minimo / 2) return "critico";
  if (actual < minimo) return "bajo";
  return "disponible";
}

export type FilaInventario = {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  unidad: UnidadMedida;
  abrev: string;
  stock: number;
  minimo: number;
  capacidad: number;
  nivel: NivelStock;
};

export type Movimiento = {
  id: string;
  insumo: string;
  tipo: TipoMovimiento;
  cantidad: string;
  detalle: string;
  fecha: string;
};

export type Solicitud = {
  id: string;
  insumo: string;
  cantidad: string;
  estado: EstadoSolicitud;
  origen: string;
  fecha: string;
};

export type FiltrosStock = { q: string; nivel: NivelStock | ""; categoria: string };

const nombreCorto = (n: { nombres: string; apellidos: string }) => `${n.nombres} ${n.apellidos.charAt(0)}.`;
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

function hace(fecha: Date): string {
  const min = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 60_000));
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `el ${fechaCorta(partesLocales(fecha).fecha)}`;
}

async function movimientos(where: object, take: number): Promise<Movimiento[]> {
  const filas = await db.movimientoStock.findMany({
    where,
    orderBy: { fecha: "desc" },
    take,
    include: {
      insumo: { select: { nombre: true, unidad: true } },
      usuario: { select: { nombres: true, apellidos: true } },
    },
  });
  return filas.map((m) => {
    const signo = m.tipo === "ENTRADA" ? "+" : m.tipo === "SALIDA" ? "-" : "±";
    const { fecha, hora } = partesLocales(m.fecha);
    const quien = m.tipo === "ENTRADA" ? "Proveedor" : nombreCorto(m.usuario);
    const referencia = m.referencia ?? (m.tipo === "AJUSTE" ? "Ajuste de inventario" : "—");
    return {
      id: m.id,
      insumo: m.insumo.nombre,
      tipo: m.tipo,
      cantidad: `${signo}${num(Number(m.cantidad))} ${UNIDAD_CORTA[m.insumo.unidad]}`,
      detalle: `${referencia} · ${quien} · ${hora}`,
      fecha: fechaCorta(fecha),
    };
  });
}

/** Todo lo que muestra la pantalla de stock. */
export async function obtenerStock(f: FiltrosStock) {
  const hoy = hoyIso();
  const inicioMes = `${hoy.slice(0, 8)}01`;
  const inicioMesAnterior = `${sumarDias(inicioMes, -1).slice(0, 8)}01`;
  const mismoDiaMesAnterior = sumarDias(inicioMesAnterior, Number(hoy.slice(8)) - 1);

  const [insumos, categorias, nuevosMes, movMes, movMesAnterior, ultimoMov, recientesHoy, ultimaAlerta, solicitudesAbiertas] =
    await Promise.all([
      db.insumo.findMany({
        where: { activo: true },
        orderBy: { codigo: "asc" },
        include: { categoria: { select: { nombre: true } } },
      }),
      db.categoriaInsumo.findMany({ orderBy: { nombre: "asc" }, select: { nombre: true } }),
      db.insumo.count({ where: { activo: true, createdAt: { gte: inicioDelDia(inicioMes) } } }),
      db.movimientoStock.count({ where: { fecha: { gte: inicioDelDia(inicioMes) } } }),
      db.movimientoStock.count({
        where: { fecha: { gte: inicioDelDia(inicioMesAnterior), lt: inicioDelDia(sumarDias(mismoDiaMesAnterior, 1)) } },
      }),
      db.movimientoStock.findFirst({ orderBy: { fecha: "desc" }, select: { fecha: true } }),
      movimientos({ fecha: { gte: inicioDelDia(hoy) } }, 6),
      db.notificacion.findFirst({ where: { tipo: "STOCK_BAJO" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
      db.solicitudReposicion.count({ where: { estado: { in: ["PENDIENTE", "APROBADA"] } } }),
    ]);

  const todas: FilaInventario[] = insumos.map((i) => {
    const stock = Number(i.stockActual);
    const minimo = Number(i.stockMinimo);
    return {
      id: i.id,
      codigo: i.codigo,
      nombre: i.nombre,
      categoria: i.categoria.nombre,
      unidad: i.unidad,
      abrev: UNIDAD_CORTA[i.unidad],
      stock,
      minimo,
      capacidad: Math.max(Number(i.capacidad ?? 0), stock, minimo, 1),
      nivel: nivelDeStock(stock, minimo),
    };
  });

  // Los más urgentes primero, como en el inventario del almacén.
  const peso: Record<NivelStock, number> = { critico: 0, bajo: 1, disponible: 2 };
  const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const filtradas = todas
    .filter((i) => !f.nivel || i.nivel === f.nivel)
    .filter((i) => !f.categoria || i.categoria === f.categoria)
    .filter((i) => !f.q || normalizar(`${i.nombre} ${i.codigo} ${i.categoria}`).includes(normalizar(f.q)))
    .sort((a, b) => peso[a.nivel] - peso[b.nivel] || a.stock / a.minimo - b.stock / b.minimo);

  const bajo = todas.filter((i) => i.nivel !== "disponible").length;
  const disponibles = todas.length - bajo;
  const recientes = recientesHoy.length ? recientesHoy : await movimientos({}, 6);

  let alerta: string | null = null;
  if (ultimaAlerta) {
    const { fecha, hora } = partesLocales(ultimaAlerta.createdAt);
    alerta = `Logística y Almacén fueron notificados automáticamente el ${fechaCorta(fecha)} a las ${hora}.`;
  }

  const pct = movMesAnterior ? Math.round(((movMes - movMesAnterior) / movMesAnterior) * 100) : null;
  const mesAnterior = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" })
    .format(new Date(`${inicioMesAnterior}T00:00:00Z`))
    .toLowerCase();

  return {
    inventario: filtradas,
    totalInventario: todas.length,
    categorias: categorias.map((c) => c.nombre),
    opcionesInsumo: todas.map((i) => ({ id: i.id, nombre: i.nombre, codigo: i.codigo, abrev: i.abrev, stock: i.stock, minimo: i.minimo, capacidad: i.capacidad })),
    kpis: {
      registrados: { value: todas.length, delta: nuevosMes ? `+${nuevosMes}` : undefined, caption: nuevosMes ? "nuevos este mes" : "activos en el almacén" },
      disponibles: {
        value: disponibles,
        delta: todas.length ? `${Math.round((disponibles / todas.length) * 100)}%` : undefined,
        caption: "del inventario",
      },
      bajo: { value: bajo, caption: "requieren reposición" },
      movimientos: {
        value: movMes,
        delta: pct === null ? undefined : `${pct >= 0 ? "+" : "−"}${Math.abs(pct)}%`,
        trend: (pct ?? 0) >= 0 ? ("up" as const) : ("down" as const),
        caption: `vs. ${mesAnterior}`,
      },
    },
    bajoMinimo: bajo,
    alerta,
    solicitudesAbiertas,
    actualizado: ultimoMov ? `actualizado ${hace(ultimoMov.fecha)}` : "sin movimientos",
    recientes,
    recientesSonDeHoy: recientesHoy.length > 0,
  };
}

/** Kardex completo (últimos movimientos) para "Ver todo". */
export async function kardex(take = 100) {
  return movimientos({}, take);
}

/** Solicitudes de reposición, abiertas primero. */
export async function solicitudesReposicion(): Promise<Solicitud[]> {
  const filas = await db.solicitudReposicion.findMany({
    orderBy: [{ estado: "asc" }, { createdAt: "desc" }],
    take: 50,
    include: {
      insumo: { select: { nombre: true, unidad: true } },
      creadaPor: { select: { nombres: true, apellidos: true } },
    },
  });
  return filas.map((s) => {
    const { fecha, hora } = partesLocales(s.createdAt);
    return {
      id: s.id,
      insumo: s.insumo.nombre,
      cantidad: `${num(Number(s.cantidadSugerida))} ${UNIDAD_CORTA[s.insumo.unidad]}`,
      estado: s.estado,
      origen: s.creadaPor ? `${s.creadaPor.nombres} ${s.creadaPor.apellidos}` : "Automática (stock bajo)",
      fecha: `${fechaCorta(fecha)} · ${hora}`,
    };
  });
}
