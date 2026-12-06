import "server-only";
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

/** Contadores de la barra lateral y texto de última sincronización. */
export async function datosDeNavegacion(usuario: UsuarioSesion) {
  const [stockBajo, ticketsAbiertos, ultimoRegistro] = await Promise.all([
    puedeVer(usuario.rol, "stock")
      ? db.insumo.count({ where: { activo: true, stockActual: { lt: db.insumo.fields.stockMinimo } } })
      : Promise.resolve(0),
    db.ticket.count({
      where: { ...filtroTicketsVisibles(usuario), estado: { notIn: ["RESUELTO", "CERRADO"] } },
    }),
    db.auditoria.findFirst({
      where: { accion: { in: ["CREAR", "EDITAR", "VALIDAR"] } },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
  ]);

  return {
    counts: { "/stock": stockBajo, "/mesa-de-ayuda": ticketsAbiertos },
    lastSyncLabel: ultimoRegistro ? `Última vez ${haceCuanto(ultimoRegistro.createdAt)}` : "Sin registros aún",
  };
}

function haceCuanto(fecha: Date): string {
  const minutos = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 60_000));
  if (minutos < 1) return "hace un momento";
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.round(horas / 24);
  return `hace ${dias} ${dias === 1 ? "día" : "días"}`;
}
