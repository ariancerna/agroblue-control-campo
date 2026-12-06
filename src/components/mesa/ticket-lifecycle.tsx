import { Check, RefreshCw } from "lucide-react";
import type { PasoTicket } from "@/lib/data/tickets";
import { cn } from "@/lib/cn";

/** Ciclo de vida ITIL: Registrado → Clasificado → Diagnóstico → Resuelto → Cerrado. */
export function TicketLifecycle({ pasos }: { pasos: PasoTicket[] }) {
  return (
    <section aria-label="Ciclo de vida del ticket" className="w-full overflow-x-auto rounded-lg border border-border-default bg-bg-surface">
      <ol className="flex min-w-[560px] items-center px-6 py-[18px]">
        {pasos.map((p, i) => (
          <li key={p.estado} className={cn("flex items-center", i > 0 && "flex-1")}>
            {i > 0 && (
              <span
                className={cn("h-0.5 min-w-px flex-1", p.estadoPaso === "pendiente" ? "bg-border-default" : "bg-accent-leaf")}
                aria-hidden
              />
            )}
            <div className="flex shrink-0 flex-col items-center gap-1.5" aria-current={p.estadoPaso === "actual" ? "step" : undefined}>
              <span
                className={cn(
                  "flex size-[30px] items-center justify-center rounded-full",
                  p.estadoPaso === "hecho" && "bg-accent-leaf text-text-on-brand",
                  p.estadoPaso === "actual" && "bg-brand-primary text-text-on-brand shadow-[0_0_0_5px_color-mix(in_srgb,var(--color-brand-primary)_20%,transparent)]",
                  p.estadoPaso === "pendiente" && "border border-border-default bg-bg-canvas text-caption text-text-muted",
                )}
              >
                {p.estadoPaso === "hecho" ? (
                  <Check size={16} aria-hidden />
                ) : p.estadoPaso === "actual" ? (
                  <RefreshCw size={15} aria-hidden />
                ) : (
                  i + 1
                )}
              </span>
              <span className={cn("whitespace-nowrap text-small-medium", p.estadoPaso === "pendiente" ? "text-text-muted" : "text-text-primary")}>
                {p.nombre}
              </span>
              <span className="whitespace-nowrap text-caption text-text-muted">{p.hora}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
