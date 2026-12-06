import type { Metadata } from "next";
import { Check, Clock, LifeBuoy, Plus, Ticket } from "lucide-react";
import { Topbar } from "@/components/layout/topbar";
import { KnowledgeBaseButton } from "@/components/mesa/knowledge-base-button";
import { NewTicketForm } from "@/components/mesa/new-ticket-form";
import { SlaPoliciesCard } from "@/components/mesa/sla-policies-card";
import { TicketsList } from "@/components/mesa/tickets-list";
import { ButtonLink } from "@/components/ui/button";
import { KpiCard } from "@/components/ui/kpi-card";
import { PageHeader } from "@/components/ui/page-header";
import { requerirPermiso } from "@/lib/auth";
import { leerFiltrosTickets, obtenerMesaDeAyuda } from "@/lib/data/tickets";

export const metadata: Metadata = { title: "Mesa de ayuda · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

export default async function MesaDeAyudaPage({ searchParams }: PageProps<"/mesa-de-ayuda">) {
  const [user, params] = await Promise.all([requerirPermiso("mesaAyuda", "lectura"), searchParams]);
  const filtros = leerFiltrosTickets(params);
  const mesa = await obtenerMesaDeAyuda(user, filtros);
  const { abiertos, enAtencion, cumplimiento, tiempo } = mesa.kpis;
  const puedeCrear = user.nivel === "edita";

  return (
    <>
      <Topbar section="Gestión" page="Mesa de ayuda" />

      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <PageHeader
          overline="Soporte TI · Operación del servicio"
          title="Mesa de ayuda"
          description="Reporta incidencias o solicitudes del sistema. Soporte TI las atiende según los niveles de servicio (SLA) acordados."
          actions={
            <>
              <KnowledgeBaseButton />
              {puedeCrear && (
                <ButtonLink href="#nuevo-ticket" icon={Plus}>
                  Nuevo ticket
                </ButtonLink>
              )}
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
          <KpiCard tone="brand" icon={Ticket} label="Tickets abiertos" {...abiertos} />
          <KpiCard tone="info" icon={LifeBuoy} label="En atención" {...enAtencion} />
          <KpiCard tone="leaf" icon={Check} label="Cumplimiento de SLA" {...cumplimiento} />
          <KpiCard tone="warning" icon={Clock} label="Tiempo prom. de resolución" {...tiempo} />
        </div>

        <div className="flex flex-col items-start gap-5 xl:flex-row">
          <TicketsList filas={mesa.filas} contadores={mesa.contadores} filtros={filtros} />
          <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
            {puedeCrear && <NewTicketForm />}
            <SlaPoliciesCard politicas={mesa.politicas} />
          </aside>
        </div>
      </main>
    </>
  );
}
