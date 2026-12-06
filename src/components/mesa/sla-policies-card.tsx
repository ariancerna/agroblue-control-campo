import { ShieldCheck } from "lucide-react";
import type { Prioridad } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { PRIORIDAD_INFO } from "@/lib/tickets";

type Politica = { prioridad: Prioridad; horas: number; descripcion: string };

export function SlaPoliciesCard({ politicas }: { politicas: Politica[] }) {
  return (
    <section className="flex w-full flex-col items-start gap-3 rounded-lg border border-border-default bg-bg-surface p-6">
      <div className="flex w-full items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-h3 text-text-primary">Niveles de servicio (SLA)</h2>
          <p className="text-caption text-text-muted">Tiempo máximo de resolución</p>
        </div>
        <ShieldCheck size={18} className="shrink-0 text-accent-leaf" aria-hidden />
      </div>
      <ul className="flex w-full flex-col gap-3">
        {politicas.map((p) => (
          <li key={p.prioridad} className="flex w-full items-center gap-2.5">
            <span className={cn("size-2.5 shrink-0 rounded-full", PRIORIDAD_INFO[p.prioridad].punto)} aria-hidden />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-small-medium text-text-primary">{PRIORIDAD_INFO[p.prioridad].nombre}</span>
              <span className="truncate text-caption text-text-muted">{p.descripcion}</span>
            </span>
            <span className="whitespace-nowrap text-small-medium text-text-primary">
              {p.horas} {p.horas === 1 ? "hora" : "horas"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
