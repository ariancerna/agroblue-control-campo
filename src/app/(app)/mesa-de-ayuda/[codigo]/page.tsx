import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Topbar } from "@/components/layout/topbar";
import { TicketActions } from "@/components/mesa/ticket-actions";
import { TicketActivity } from "@/components/mesa/ticket-activity";
import { TicketAffectedCard, TicketDetailsCard, TicketSlaCard } from "@/components/mesa/ticket-aside";
import { TicketLifecycle } from "@/components/mesa/ticket-lifecycle";
import { Badge } from "@/components/ui/badge";
import { requerirPermiso } from "@/lib/auth";
import { detalleTicket } from "@/lib/data/tickets";
import { ESTADO_TICKET, PRIORIDAD_INFO, TIPO_TICKET } from "@/lib/tickets";

export const metadata: Metadata = { title: "Detalle de ticket · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

export default async function TicketPage({ params }: PageProps<"/mesa-de-ayuda/[codigo]">) {
  const [user, { codigo }] = await Promise.all([requerirPermiso("mesaAyuda", "lectura"), params]);
  const ticket = await detalleTicket(decodeURIComponent(codigo), user);
  if (!ticket) notFound();

  const estado = ESTADO_TICKET[ticket.estado];
  const prioridad = PRIORIDAD_INFO[ticket.prioridad];

  return (
    <>
      <Topbar section="Mesa de ayuda" page={ticket.codigo} />

      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <Link
          href="/mesa-de-ayuda"
          className="flex items-center gap-1.5 self-start rounded-[4px] text-small-medium text-text-secondary outline-none hover:text-text-primary focus-visible:shadow-focus"
        >
          <ArrowLeft size={16} aria-hidden />
          Volver a Mesa de ayuda
        </Link>

        <div className="flex w-full flex-col gap-3 md:flex-row md:items-end">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-overline uppercase text-brand-primary">{ticket.codigo}</span>
              <Badge tone={prioridad.tono} showDot={false}>
                Prioridad {prioridad.nombre.toLowerCase()}
              </Badge>
              <Badge tone={estado.tone}>{estado.label}</Badge>
              <Badge tone="neutral" showDot={false}>
                {TIPO_TICKET[ticket.tipo]}
              </Badge>
            </div>
            <h1 className="text-h1 text-text-primary">{ticket.asunto}</h1>
            <p className="text-body-regular text-text-secondary">{ticket.reportado}</p>
          </div>
          <TicketActions ticketId={ticket.id} estado={ticket.estado} permisos={ticket.permisos} />
        </div>

        <TicketLifecycle pasos={ticket.pasos} />

        <div className="flex flex-col items-start gap-5 xl:flex-row">
          <TicketActivity
            ticketId={ticket.id}
            comentarios={ticket.comentarios}
            puedeComentar={ticket.permisos.comentar}
            agente={ticket.permisos.agente}
            destinatario={ticket.permisos.agente && !ticket.permisos.esSolicitante ? ticket.solicitanteNombre : "Soporte TI"}
          />
          <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
            <TicketSlaCard sla={ticket.sla} />
            <TicketDetailsCard detalles={ticket.detalles} />
            <TicketAffectedCard afectados={ticket.afectados} />
          </aside>
        </div>
      </main>
    </>
  );
}
