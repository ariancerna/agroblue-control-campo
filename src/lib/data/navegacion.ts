import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import type { UsuarioSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { MODULO_POR_RUTA, puedeEditar, puedeVer } from "@/lib/permisos";

/** Tickets que cada usuario ve en la Mesa de ayuda: Soporte TI y Administración ven todos. */
export function filtroTicketsVisibles(usuario: UsuarioSesion): Prisma.TicketWhereInput {
  if (puedeEditar(usuario.rol, "usuarios")) return {};
  return { solicitanteId: usuario.id };
}

export function rutasPermitidas(usuario: UsuarioSesion): string[] {
  return Object.entries(MODULO_POR_RUTA)
    .filter(([, modulo]) => modulo === null || puedeVer(usuario.rol, modulo))
    .map(([ruta]) => ruta);
}

/** Contadores de la barra lateral y de la barra inferior (una consulta por petición). */
export const datosDeNavegacion = cache(async (usuario: UsuarioSesion) => {
  const [stockBajo, ticketsAbiertos] = await Promise.all([
    puedeVer(usuario.rol, "stock")
      ? db.insumo.count({ where: { activo: true, stockActual: { lt: db.insumo.fields.stockMinimo } } })
      : Promise.resolve(0),
    db.ticket.count({
      where: { ...filtroTicketsVisibles(usuario), estado: { notIn: ["RESUELTO", "CERRADO"] } },
    }),
  ]);

  return {
    counts: { "/stock": stockBajo, "/mesa-de-ayuda": ticketsAbiertos },
  };
});
