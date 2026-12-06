"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { EstadoSolicitud } from "@/generated/prisma/enums";
import { validarPermiso } from "@/lib/auth";
import { db } from "@/lib/db";
import { UNIDAD_CORTA } from "@/lib/unidades";

export type ResultadoStock = { ok: boolean; error?: string; mensaje?: string };

const cantidadValida = (n: number) => Number.isFinite(n) && n > 0 && n <= 1_000_000 && Math.round(n * 100) === n * 100;

/** Ingreso de mercadería por guía: movimiento ENTRADA y aumento de stock en una transacción. */
export async function registrarIngreso(datos: { insumoId: string; cantidad: number; guia: string }): Promise<ResultadoStock> {
  const permiso = await validarPermiso("stock", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  if (!cantidadValida(datos.cantidad)) return { ok: false, error: "Indica una cantidad mayor que cero (máx. 2 decimales)." };
  const guia = datos.guia.trim().toUpperCase().slice(0, 30);
  if (!guia) return { ok: false, error: "Indica el número de guía de remisión." };

  const resultado = await db.$transaction(async (tx) => {
    const insumo = await tx.insumo.update({
      where: { id: datos.insumoId },
      data: { stockActual: { increment: new Prisma.Decimal(datos.cantidad) } },
      select: { id: true, nombre: true, unidad: true, stockActual: true, stockMinimo: true },
    });
    await tx.movimientoStock.create({
      data: {
        insumoId: insumo.id,
        tipo: "ENTRADA",
        cantidad: new Prisma.Decimal(datos.cantidad),
        stockResultante: insumo.stockActual,
        referencia: guia.startsWith("GU") ? guia : `Guía ${guia}`,
        usuarioId: permiso.usuario.id,
      },
    });
    // Si el ingreso repone el mínimo, las solicitudes abiertas quedan atendidas.
    if (!insumo.stockActual.lessThan(insumo.stockMinimo)) {
      await tx.solicitudReposicion.updateMany({
        where: { insumoId: insumo.id, estado: { in: ["PENDIENTE", "APROBADA"] } },
        data: { estado: "ATENDIDA", atendidaAt: new Date() },
      });
    }
    await tx.auditoria.create({
      data: {
        usuarioId: permiso.usuario.id,
        accion: "CREAR",
        entidad: "movimiento_stock",
        entidadId: insumo.id,
        detalle: { tipo: "ENTRADA", cantidad: datos.cantidad, guia },
      },
    });
    return insumo;
  });

  revalidatePath("/", "layout");
  return {
    ok: true,
    mensaje: `Ingreso registrado: ${resultado.nombre} queda con ${Number(resultado.stockActual)} ${UNIDAD_CORTA[resultado.unidad]}.`,
  };
}

/** Solicitud de reposición manual; avisa a Almacén y Administración. */
export async function solicitarReposicion(datos: { insumoId: string; cantidad: number }): Promise<ResultadoStock> {
  const permiso = await validarPermiso("stock", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  if (!cantidadValida(datos.cantidad)) return { ok: false, error: "Indica una cantidad mayor que cero (máx. 2 decimales)." };

  const insumo = await db.insumo.findFirst({ where: { id: datos.insumoId, activo: true }, select: { id: true, nombre: true, unidad: true } });
  if (!insumo) return { ok: false, error: "Selecciona un insumo." };
  const abierta = await db.solicitudReposicion.findFirst({
    where: { insumoId: insumo.id, estado: { in: ["PENDIENTE", "APROBADA"] } },
    select: { id: true },
  });
  if (abierta) return { ok: false, error: `Ya hay una solicitud abierta para ${insumo.nombre}.` };

  const destinatarios = await db.usuario.findMany({
    where: { activo: true, rol: { in: ["ALMACEN", "ADMINISTRADOR"] }, id: { not: permiso.usuario.id } },
    select: { id: true },
  });
  const unidad = UNIDAD_CORTA[insumo.unidad];
  await db.$transaction([
    db.solicitudReposicion.create({
      data: { insumoId: insumo.id, cantidadSugerida: new Prisma.Decimal(datos.cantidad), creadaPorId: permiso.usuario.id },
    }),
    db.notificacion.createMany({
      data: destinatarios.map((u) => ({
        usuarioId: u.id,
        tipo: "STOCK_BAJO" as const,
        titulo: `Reposición solicitada: ${insumo.nombre}`,
        mensaje: `${permiso.usuario.nombre} solicitó ${datos.cantidad} ${unidad}`,
        enlace: "/stock?solicitudes=1",
      })),
    }),
    db.auditoria.create({
      data: {
        usuarioId: permiso.usuario.id,
        accion: "CREAR",
        entidad: "solicitud_reposicion",
        entidadId: insumo.id,
        detalle: { cantidad: datos.cantidad },
      },
    }),
  ]);
  revalidatePath("/", "layout");
  return { ok: true, mensaje: `Solicitud de reposición de ${insumo.nombre} enviada.` };
}

const TRANSICIONES: Record<EstadoSolicitud, EstadoSolicitud[]> = {
  PENDIENTE: ["APROBADA", "RECHAZADA", "ATENDIDA"],
  APROBADA: ["ATENDIDA", "RECHAZADA"],
  ATENDIDA: [],
  RECHAZADA: [],
};

export async function cambiarEstadoSolicitud(id: string, estado: EstadoSolicitud): Promise<ResultadoStock> {
  const permiso = await validarPermiso("stock", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  const actual = await db.solicitudReposicion.findUnique({ where: { id }, select: { estado: true } });
  if (!actual || !TRANSICIONES[actual.estado].includes(estado)) return { ok: false, error: "Cambio de estado no permitido." };

  await db.$transaction([
    db.solicitudReposicion.update({
      where: { id },
      data: { estado, atendidaAt: estado === "ATENDIDA" ? new Date() : undefined },
    }),
    db.auditoria.create({
      data: { usuarioId: permiso.usuario.id, accion: "EDITAR", entidad: "solicitud_reposicion", entidadId: id, detalle: { estado } },
    }),
  ]);
  revalidatePath("/", "layout");
  return { ok: true };
}
