"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, Clock, Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { FilaTicket, FiltrosTickets, TonoSla } from "@/lib/data/tickets";
import { cn } from "@/lib/cn";
import { ESTADO_TICKET, PESTANAS_TICKETS, PRIORIDAD_INFO, codigoEnRuta, type PestanaTickets } from "@/lib/tickets";

const tonoSla: Record<TonoSla, string> = {
  danger: "text-status-danger",
  warning: "text-status-warning",
  normal: "text-text-secondary",
  success: "text-accent-leaf-strong",
};

const columnas = [
  { titulo: "Ticket", clase: "min-w-0 flex-1" },
  { titulo: "Prioridad", clase: "w-[70px]" },
  { titulo: "Solicitante", clase: "w-[120px]" },
  { titulo: "SLA", clase: "w-[124px]" },
  { titulo: "Estado", clase: "w-[96px]" },
];

type TicketsListProps = {
  filas: FilaTicket[];
  contadores: Record<PestanaTickets, number>;
  filtros: FiltrosTickets;
};

export function TicketsList({ filas, contadores, filtros }: TicketsListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendiente, startTransition] = useTransition();
  const [q, setQ] = useState(filtros.q);
  const primera = useRef(true);

  const ir = (cambios: Partial<FiltrosTickets>) => {
    const f = { ...filtros, ...cambios };
    const params = new URLSearchParams();
    if (f.pestana !== "todos") params.set("estado", f.pestana);
    if (f.q) params.set("q", f.q);
    const query = params.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  };

  // Búsqueda con espera corta para no consultar en cada tecla.
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    const t = setTimeout(() => ir({ q: q.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <section
      className={cn(
        "flex w-full min-w-0 flex-col items-start gap-3 rounded-lg border border-border-default bg-bg-surface p-6 transition-opacity xl:flex-1",
        pendiente && "opacity-70",
      )}
      aria-busy={pendiente}
    >
      <div className="flex w-full flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Estado de los tickets" className="flex max-w-full items-start gap-5 overflow-x-auto">
          {PESTANAS_TICKETS.map((p) => {
            const activa = p.value === filtros.pestana;
            return (
              <button
                key={p.value}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => ir({ pestana: p.value })}
                className="flex shrink-0 cursor-pointer flex-col items-start gap-2 rounded-[4px] outline-none focus-visible:shadow-focus"
              >
                <span className="flex items-center gap-1.5">
                  <span className={cn("whitespace-nowrap text-small-medium", activa ? "text-text-primary" : "text-text-muted")}>{p.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-px text-caption",
                      activa ? "bg-brand-primary-soft text-brand-primary" : "bg-bg-canvas text-text-muted",
                    )}
                  >
                    {contadores[p.value]}
                  </span>
                </span>
                <span className={cn("h-0.5 w-full", activa ? "bg-brand-primary" : "bg-transparent")} aria-hidden />
              </button>
            );
          })}
        </div>
        <div className="hidden h-px min-w-px flex-1 sm:block" />
        <label className="flex h-9 w-full items-center gap-2 rounded-md border border-border-default px-3 py-2 focus-within:border-brand-primary focus-within:shadow-focus sm:w-[170px]">
          <Search size={16} className="shrink-0 text-text-muted" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar ticket…"
            aria-label="Buscar ticket"
            className="min-w-0 flex-1 bg-transparent text-small-regular text-text-primary outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:appearance-none"
          />
        </label>
      </div>

      <div className="w-full overflow-x-auto">
        <div role="table" className="flex min-w-[640px] flex-col">
          <div role="row" className="flex w-full items-start gap-4 rounded-[8px] bg-bg-subtle px-4 py-2.5">
            {columnas.map((c) => (
              <div key={c.titulo} role="columnheader" className={cn("flex shrink-0 text-overline uppercase whitespace-nowrap text-text-muted", c.clase)}>
                {c.titulo}
              </div>
            ))}
          </div>

          {filas.length === 0 && (
            <div role="row" className="flex px-4 py-6">
              <p role="cell" className="text-small-regular text-text-muted">
                {filtros.q ? "No hay tickets que coincidan con la búsqueda." : "No hay tickets en esta vista."}
              </p>
            </div>
          )}

          {filas.map((t) => {
            const prioridad = PRIORIDAD_INFO[t.prioridad];
            const estado = ESTADO_TICKET[t.estado];
            const IconoSla = t.sla.resuelto ? Check : Clock;
            return (
              <Link
                key={t.codigo}
                href={`/mesa-de-ayuda/${codigoEnRuta(t.codigo)}`}
                role="row"
                className="flex w-full items-center gap-4 border-b border-border-default px-4 py-3 outline-none transition-colors last:border-b-0 hover:bg-bg-subtle focus-visible:bg-bg-subtle"
              >
                <div role="cell" className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-small-medium text-text-primary">{t.asunto}</span>
                  <span className="truncate text-caption text-text-muted">{t.meta}</span>
                </div>
                <div role="cell" className="flex w-[70px] shrink-0 items-center">
                  <Badge tone={prioridad.tono} showDot={false}>
                    {prioridad.nombre}
                  </Badge>
                </div>
                <div role="cell" className="flex w-[120px] shrink-0 items-center gap-2">
                  <Avatar name={t.solicitanteCompleto} src={t.solicitanteFoto} />
                  <span className="truncate text-small-regular text-text-secondary">{t.solicitante}</span>
                </div>
                <div role="cell" className={cn("flex w-[124px] shrink-0 items-center gap-1.5", tonoSla[t.sla.tono])}>
                  <IconoSla size={14} className="shrink-0" aria-hidden />
                  <span className="truncate text-caption">{t.sla.texto}</span>
                </div>
                <div role="cell" className="flex w-[96px] shrink-0 items-center">
                  <Badge tone={estado.tone}>{estado.label}</Badge>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
