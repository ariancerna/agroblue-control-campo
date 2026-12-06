"use client";

import { useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, ChevronDown, ClipboardList, MapPin, type LucideIcon } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/cn";
import { PERIODOS, urlReporte, type FiltrosReporte, type Periodo } from "@/lib/reportes-url";

type ReportToolbarProps = {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  opcionesPeriodo: { value: string; label: string }[];
  sectores: string[];
  tipos: string[];
  hoy: string;
};

/** Botón de filtro con un select nativo encima (accesible y con el selector del sistema en móvil). */
function FilterPill({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="relative flex shrink-0 items-center gap-2 overflow-hidden rounded-md border border-border-default bg-bg-surface px-3.5 py-[9px] focus-within:shadow-focus">
      <Icon size={16} className="shrink-0 text-text-secondary" aria-hidden />
      <span className="whitespace-nowrap text-small-medium text-text-primary">{label}</span>
      <ChevronDown size={14} className="shrink-0 text-text-secondary" aria-hidden />
      {children}
    </div>
  );
}

const overlay = "absolute inset-0 size-full cursor-pointer opacity-0";

export function ReportToolbar({ filtros, etiquetaPeriodo, opcionesPeriodo, sectores, tipos, hoy }: ReportToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendiente, startTransition] = useTransition();

  const ir = (cambios: Partial<FiltrosReporte>) =>
    startTransition(() => router.replace(urlReporte(pathname, { ...filtros, ...cambios }, hoy), { scroll: false }));

  return (
    <div className={cn("flex w-full flex-wrap items-center gap-3 transition-opacity", pendiente && "opacity-70")} aria-busy={pendiente}>
      <Segmented<Periodo>
        variant="brand"
        label="Periodo del reporte"
        options={PERIODOS}
        value={filtros.periodo}
        onChange={(periodo) => ir({ periodo, ref: "" })}
      />
      <div className="hidden h-px min-w-px flex-1 lg:block" />

      <FilterPill icon={Calendar} label={etiquetaPeriodo}>
        {filtros.periodo === "diario" ? (
          <input
            type="date"
            aria-label="Día del reporte"
            className={overlay}
            value={filtros.ref}
            max={hoy}
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => e.target.value && ir({ ref: e.target.value })}
          />
        ) : (
          <select
            aria-label={filtros.periodo === "mensual" ? "Mes del reporte" : "Semana del reporte"}
            className={overlay}
            value={filtros.ref}
            onChange={(e) => ir({ ref: e.target.value })}
          >
            {opcionesPeriodo.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
      </FilterPill>

      <FilterPill icon={MapPin} label={filtros.sector || "Todos los sectores"}>
        <select aria-label="Sector" className={overlay} value={filtros.sector} onChange={(e) => ir({ sector: e.target.value })}>
          <option value="">Todos los sectores</option>
          {sectores.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </FilterPill>

      <FilterPill icon={ClipboardList} label={filtros.tipo || "Todos los tipos"}>
        <select aria-label="Tipo de atención" className={overlay} value={filtros.tipo} onChange={(e) => ir({ tipo: e.target.value })}>
          <option value="">Todos los tipos</option>
          {tipos.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </FilterPill>
    </div>
  );
}
