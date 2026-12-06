"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, ChevronDown, ClipboardList, MapPin, type LucideIcon } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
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

/** Aspecto de los botones de filtro (píldora con ícono, valor y flecha). */
const pill =
  "flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border-default bg-bg-surface px-3.5 py-[9px] text-left outline-none focus-visible:shadow-focus aria-expanded:shadow-focus";

function PillContent({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <>
      <Icon size={16} className="shrink-0 text-text-secondary" aria-hidden />
      <span className="whitespace-nowrap text-small-medium text-text-primary">{label}</span>
      <ChevronDown size={14} className="shrink-0 text-text-secondary" aria-hidden />
    </>
  );
}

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

      {filtros.periodo === "diario" ? (
        <DatePicker
          aria-label="Día del reporte"
          value={filtros.ref}
          max={hoy}
          onChange={(e) => e.target.value && ir({ ref: e.target.value })}
          className="shrink-0"
          triggerClassName={pill}
          renderValue={() => <PillContent icon={Calendar} label={etiquetaPeriodo} />}
        />
      ) : (
        <Select
          aria-label={filtros.periodo === "mensual" ? "Mes del reporte" : "Semana del reporte"}
          value={filtros.ref}
          onChange={(e) => ir({ ref: e.target.value })}
          menuMinWidth={220}
          className="shrink-0"
          triggerClassName={pill}
          renderValue={() => <PillContent icon={Calendar} label={etiquetaPeriodo} />}
        >
          {opcionesPeriodo.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}

      <Select
        aria-label="Sector"
        value={filtros.sector}
        onChange={(e) => ir({ sector: e.target.value })}
        menuMinWidth={200}
        className="shrink-0"
        triggerClassName={pill}
        renderValue={(etiqueta) => <PillContent icon={MapPin} label={etiqueta} />}
      >
        <option value="">Todos los sectores</option>
        {sectores.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Select>

      <Select
        aria-label="Tipo de atención"
        value={filtros.tipo}
        onChange={(e) => ir({ tipo: e.target.value })}
        menuMinWidth={220}
        className="shrink-0"
        triggerClassName={pill}
        renderValue={(etiqueta) => <PillContent icon={ClipboardList} label={etiqueta} />}
      >
        <option value="">Todos los tipos</option>
        {tipos.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </Select>
    </div>
  );
}
