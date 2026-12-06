import "server-only";
import type { UnidadMedida } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { aFechaDb, desdeFechaDb, desdeHoraDb, fechaCorta, hoyIso, partesLocales, sumarDias } from "@/lib/fechas";
import { ROL_INFO } from "@/lib/roles";

export type InsumoOpcion = {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  unidad: UnidadMedida;
  stockActual: number;
  stockMinimo: number;
  capacidad: number | null;
  ubicacion: string;
  ultimoIngreso: { fecha: string; cantidad: number } | null;
};

export type AtencionOpcion = {
  codigo: string;
  tipo: string;
  ubicacion: string;
  fecha: string;
  hora: string;
  responsable: string;
};

/** Insumos activos con su stock y último ingreso. */
export async function insumosDisponibles(): Promise<InsumoOpcion[]> {
  const insumos = await db.insumo.findMany({
    where: { activo: true },
    orderBy: { codigo: "asc" },
    include: {
      categoria: { select: { nombre: true } },
      movimientos: { where: { tipo: "ENTRADA" }, orderBy: { fecha: "desc" }, take: 1 },
    },
  });
  return insumos.map((i) => {
    const ingreso = i.movimientos[0];
    return {
      id: i.id,
      codigo: i.codigo,
      nombre: i.nombre,
      categoria: i.categoria.nombre,
      unidad: i.unidad,
      stockActual: Number(i.stockActual),
      stockMinimo: Number(i.stockMinimo),
      capacidad: i.capacidad === null ? null : Number(i.capacidad),
      ubicacion: i.ubicacion ?? "—",
      ultimoIngreso: ingreso
        ? { fecha: fechaCorta(partesLocales(ingreso.fecha).fecha), cantidad: Number(ingreso.cantidad) }
        : null,
    };
  });
}

const seleccionAtencion = {
  codigo: true,
  fecha: true,
  horaInicio: true,
  tipo: { select: { nombre: true } },
  lote: { select: { codigo: true, sector: { select: { nombre: true } } } },
  responsable: { select: { nombres: true, apellidos: true } },
} as const;

function aOpcion(a: {
  codigo: string;
  fecha: Date;
  horaInicio: Date;
  tipo: { nombre: string };
  lote: { codigo: string; sector: { nombre: string } };
  responsable: { nombres: string; apellidos: string };
}): AtencionOpcion {
  return {
    codigo: a.codigo,
    tipo: a.tipo.nombre,
    ubicacion: `${a.lote.sector.nombre} · ${a.lote.codigo}`,
    fecha: fechaCorta(desdeFechaDb(a.fecha)),
    hora: desdeHoraDb(a.horaInicio),
    responsable: `${a.responsable.nombres} ${a.responsable.apellidos}`,
  };
}

/** Atenciones a las que se puede vincular un consumo: las de los últimos 30 días. */
export async function atencionesVinculables(): Promise<AtencionOpcion[]> {
  const hoy = hoyIso();
  const filas = await db.atencion.findMany({
    where: { estado: { not: "BORRADOR" }, fecha: { gte: aFechaDb(sumarDias(hoy, -30)), lte: aFechaDb(hoy) } },
    orderBy: [{ fecha: "desc" }, { horaInicio: "desc" }],
    take: 60,
    select: seleccionAtencion,
  });
  return filas.map(aOpcion);
}

export async function atencionPorCodigo(codigo: string): Promise<AtencionOpcion | null> {
  const a = await db.atencion.findFirst({
    where: { codigo, estado: { not: "BORRADOR" } },
    select: seleccionAtencion,
  });
  return a ? aOpcion(a) : null;
}

export async function almacenerosActivos() {
  const filas = await db.usuario.findMany({
    where: { activo: true, rol: "ALMACEN" },
    orderBy: { nombres: "asc" },
    select: { id: true, nombres: true, apellidos: true, rol: true },
  });
  return filas.map((u) => ({ id: u.id, nombre: `${u.nombres} ${u.apellidos}`, cargo: ROL_INFO[u.rol].nombre }));
}
