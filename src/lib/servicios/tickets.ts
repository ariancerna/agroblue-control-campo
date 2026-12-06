import "server-only";
import type { CategoriaTicket, Prioridad, TipoTicket } from "@/generated/prisma/enums";
import { conReintento, siguienteCodigo } from "@/lib/correlativos";
import { db } from "@/lib/db";
import { codigoEnRuta } from "@/lib/tickets";

export const PRIORIDAD_NOMBRE: Record<Prioridad, string> = { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" };

export type NuevoTicket = {
  asunto: string;
  descripcion: string;
  tipo: TipoTicket;
  categoria: CategoriaTicket;
  prioridad: Prioridad;
  impacto?: Prioridad;
  equipoAfectado?: string;
  ubicacion?: string;
  canal?: string;
  solicitanteId: string;
};

/**
 * Registra un ticket: calcula el vencimiento del SLA según la prioridad, guarda la descripción
 * como primer mensaje del solicitante y avisa a Soporte TI.
 */
export async function crearTicket(datos: NuevoTicket) {
  return conReintento(() =>
    db.$transaction(async (tx) => {
      const politica = await tx.politicaSla.findUniqueOrThrow({ where: { prioridad: datos.prioridad } });
      const codigo = await siguienteCodigo(tx, "ticket");
      const ahora = new Date();

      const ticket = await tx.ticket.create({
        data: {
          ...datos,
          codigo,
          createdAt: ahora,
          slaVenceAt: new Date(ahora.getTime() + politica.horasResolucion * 3_600_000),
          comentarios: {
            create: { tipo: "PUBLICO", autorId: datos.solicitanteId, contenido: datos.descripcion, createdAt: ahora },
          },
        },
        include: { comentarios: { select: { id: true } } },
      });

      const soporte = await tx.usuario.findMany({
        where: { rol: "SOPORTE_TI", activo: true, id: { not: datos.solicitanteId } },
        select: { id: true },
      });
      if (soporte.length) {
        await tx.notificacion.createMany({
          data: soporte.map((u) => ({
            usuarioId: u.id,
            tipo: "TICKET" as const,
            titulo: `Nuevo ticket ${codigo} · prioridad ${PRIORIDAD_NOMBRE[datos.prioridad].toLowerCase()}`,
            mensaje: datos.asunto,
            enlace: `/mesa-de-ayuda/${codigoEnRuta(codigo)}`,
          })),
        });
      }

      await tx.auditoria.create({
        data: { usuarioId: datos.solicitanteId, accion: "CREAR", entidad: "ticket", entidadId: ticket.id, detalle: { codigo } },
      });
      return ticket;
    }),
  );
}
