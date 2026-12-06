"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Calendar } from "lucide-react";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { formatDateRange } from "@/lib/format";

export type Periodo = { desde: string; hasta: string };

type PeriodFieldProps = {
  label: string;
  value: Periodo | null;
  onChange: (value: Periodo | null) => void;
  className?: string;
};

/** Campo de rango de fechas: muestra "01/05 – 16/05/2026" y abre los campos Desde/Hasta. */
export function PeriodField({ label, value, onChange, className }: PeriodFieldProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const update = (key: keyof Periodo, date: string) => {
    if (!date) return;
    const next = { desde: value?.desde ?? date, hasta: value?.hasta ?? date, [key]: date };
    if (next.desde > next.hasta) next[key === "desde" ? "hasta" : "desde"] = date;
    onChange(next);
  };

  return (
    <div ref={rootRef} className={cn("relative flex flex-col items-start gap-1.5", className)}>
      <label htmlFor={id} className="text-small-medium text-text-primary">
        {label}
      </label>
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex w-full cursor-pointer items-center gap-2 overflow-hidden rounded-md border bg-bg-surface px-3.5 py-2.75 text-left outline-none",
          open
            ? "border-[1.5px] border-brand-primary shadow-focus"
            : "border-border-default focus-visible:border-[1.5px] focus-visible:border-brand-primary focus-visible:shadow-focus",
        )}
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-body-regular",
            value ? "text-text-primary" : "text-text-muted",
          )}
        >
          {value ? formatDateRange(value.desde, value.hasta) : "Seleccionar"}
        </span>
        <Calendar size={18} className="shrink-0 text-text-muted" aria-hidden />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={label}
          className="absolute top-full left-0 z-20 mt-2 flex w-[280px] flex-col gap-3 rounded-lg border border-border-default bg-bg-surface p-4 shadow-xs"
        >
          <Field type="date" label="Desde" value={value?.desde ?? ""} onChange={(e) => update("desde", e.target.value)} />
          <Field type="date" label="Hasta" value={value?.hasta ?? ""} onChange={(e) => update("hasta", e.target.value)} />
        </div>
      )}
    </div>
  );
}
