import Link from "next/link";
import { Clock, RefreshCw } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { DetalleTicket, TonoSla } from "@/lib/data/tickets";
import { cn } from "@/lib/cn";

const tono: Record<TonoSla, { caja: string; texto: string; barra: string }> = {
  danger: { caja: "bg-status-danger-soft text-status-danger", texto: "text-status-danger", barra: "bg-status-danger" },
  warning: { caja: "bg-status-warning-soft text-status-warning", texto: "text-status-warning", barra: "bg-status-warning" },
  normal: { caja: "bg-brand-primary-soft text-brand-primary", texto: "text-brand-primary", barra: "bg-brand-primary" },
  success: { caja: "bg-accent-leaf-soft text-accent-leaf", texto: "text-accent-leaf-strong", barra: "bg-accent-leaf" },
};

const tarjeta = "flex w-full flex-col items-start gap-3 rounded-lg border border-border-default bg-bg-surface p-6";

export function TicketSlaCard({ sla }: { sla: DetalleTicket["sla"] }) {
  const t = tono[sla.tono];
  return (
    <section className={tarjeta} aria-label="Nivel de servicio">
      <div className="flex items-center gap-2.5">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", t.caja)}>
          <Clock size={20} aria-hidden />
        </span>
        <div className="flex flex-col">
          <span className="text-caption text-text-muted">{sla.etiqueta}</span>
          <span className={cn("text-h2", t.texto)}>{sla.valor}</span>
        </div>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-[4px] bg-bg-canvas"
        role="progressbar"
        aria-label="Tiempo transcurrido del SLA"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(sla.progreso * 100)}
      >
        <div className={cn("h-full rounded-[4px]", t.barra)} style={{ width: `${sla.progreso * 100}%` }} />
      </div>
      <div className="flex w-full items-start text-caption text-text-muted">
        <span className="min-w-0 flex-1">{sla.izquierda}</span>
        <span className="whitespace-nowrap">{sla.meta}</span>
      </div>
    </section>
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full items-center gap-2">
      <dt className="min-w-0 flex-1 text-small-regular text-text-muted">{etiqueta}</dt>
      <dd className="flex shrink-0 items-center gap-2 text-right text-small-medium text-text-primary">{children}</dd>
    </div>
  );
}

export function TicketDetailsCard({ detalles }: { detalles: DetalleTicket["detalles"] }) {
  return (
    <section className={tarjeta}>
      <h2 className="text-h3 text-text-primary">Detalles del ticket</h2>
      <dl className="flex w-full flex-col gap-3">
        <Dato etiqueta="Asignado a">
          {detalles.asignado ? (
            <>
              <Avatar name={detalles.asignado} src={detalles.asignadoFoto} />
              {detalles.asignado}
            </>
          ) : (
            <span className="text-text-muted">Sin asignar</span>
          )}
        </Dato>
        <Dato etiqueta="Grupo">{detalles.grupo}</Dato>
        <Dato etiqueta="Categoría">{detalles.categoria}</Dato>
        <Dato etiqueta="Impacto / Urgencia">{detalles.impacto}</Dato>
        <Dato etiqueta="Equipo afectado">{detalles.equipo}</Dato>
        <Dato etiqueta="Ubicación">{detalles.ubicacion}</Dato>
        <Dato etiqueta="Canal">{detalles.canal}</Dato>
      </dl>
    </section>
  );
}

export function TicketAffectedCard({ afectados }: { afectados: DetalleTicket["afectados"] }) {
  if (afectados.length === 0) return null;
  return (
    <section className={tarjeta}>
      <div className="flex w-full items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-h3 text-text-primary">Registros afectados</h2>
          <p className="truncate text-caption text-text-muted">Guardados localmente, pendientes de sincronizar</p>
        </div>
        <Badge tone="warning">{afectados.length}</Badge>
      </div>
      <ul className="flex w-full flex-col gap-3">
        {afectados.map((a) => (
          <li key={a.codigo} className="flex items-center gap-2.5">
            <RefreshCw size={16} className="shrink-0 text-status-warning" aria-hidden />
            {a.codigo.startsWith("AT-") ? (
              <Link href={`/historial?atencion=${a.codigo}`} className="text-small-medium text-brand-primary hover:underline">
                {a.codigo}
              </Link>
            ) : (
              <span className="text-small-medium text-brand-primary">{a.codigo}</span>
            )}
            <span className="truncate text-caption text-text-muted">{a.detalle}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
