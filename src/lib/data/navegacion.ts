import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import type { UsuarioSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACCESO_POR_RUTA, puedeEditar, puedeEntrar, puedeVer } from "@/lib/permisos";

/** Tickets que cada usuario ve en la Mesa de ayuda: Soporte TI y Administración ven todos. */
export function filtroTicketsVisibles(usuario: UsuarioSesion): Prisma.TicketWhereInput {
  if (puedeEditar(usuario.rol, "usuarios")) return {};
  return { solicitanteId: usuario.id };
}

/** Rutas del menú que el usuario puede abrir: así no aparece nada que lo devuelva con "sin permiso". */
export function rutasPermitidas(usuario: UsuarioSesion): string[] {
  return Object.entries(ACCESO_POR_RUTA)
    .filter(([, acceso]) => puedeEntrar(usuario.rol, acceso))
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
