import Link from "next/link";
import { Check, Clock, Ticket, TriangleAlert, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import type { Alerta, TipoAlerta } from "@/lib/data/panel";

const alertStyles: Record<TipoAlerta, { icon: LucideIcon; className: string }> = {
  stock: { icon: TriangleAlert, className: "bg-status-warning-soft text-status-warning" },
  ticket: { icon: Ticket, className: "bg-status-info-soft text-status-info" },
  pendiente: { icon: Clock, className: "bg-status-danger-soft text-status-danger" },
  respaldo: { icon: Check, className: "bg-accent-leaf-soft text-accent-leaf" },
};

type AlertsCardProps = {
  alertas: Alerta[];
  nuevas: number;
};

export function AlertsCard({ alertas, nuevas }: AlertsCardProps) {
  return (
    <Card className="w-full shrink-0 gap-3.5 xl:w-[380px]">
      <CardHeader
        title="Alertas y avisos"
        description="Requieren tu atención"
        action={nuevas > 0 && <Badge tone="danger">{nuevas} {nuevas === 1 ? "nueva" : "nuevas"}</Badge>}
      />

      {alertas.length === 0 && <p className="text-small-regular text-text-muted">No tienes avisos pendientes.</p>}

      <ul className="flex w-full flex-col gap-3.5">
        {alertas.map((alerta) => {
          const { icon: Icon, className } = alertStyles[alerta.tipo];
          const contenido = (
            <>
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-md ${className}`}>
                <Icon size={18} aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-small-medium text-text-primary">{alerta.titulo}</p>
                <p className="text-caption text-text-muted">{alerta.detalle}</p>
              </div>
              <span className="whitespace-nowrap text-caption text-text-muted">{alerta.hace}</span>
            </>
          );
          return (
            <li key={alerta.id}>
              {alerta.enlace ? (
                <Link
                  href={alerta.enlace}
                  className="flex w-full items-start gap-3 rounded-md outline-none focus-visible:shadow-focus"
                >
                  {contenido}
                </Link>
              ) : (
                <div className="flex w-full items-start gap-3">{contenido}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
