"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Tema } from "@/lib/tema";
import { elegirTema, useTema } from "./theme";

const OPCIONES: { value: Tema; label: string; icon: LucideIcon }[] = [
  { value: "sistema", label: "Sistema", icon: Monitor },
  { value: "claro", label: "Claro", icon: Sun },
  { value: "oscuro", label: "Oscuro", icon: Moon },
];

/** Sistema / Claro / Oscuro. La elección se guarda en este equipo. */
export function ThemeSelector({ className }: { className?: string }) {
  const tema = useTema();
  return (
    <div role="radiogroup" aria-label="Tema" className={cn("flex gap-0.5 rounded-md bg-bg-canvas p-[3px]", className)}>
      {OPCIONES.map(({ value, label, icon: Icon }) => {
        const activo = tema === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => elegirTema(value)}
            className={cn(
              "flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] px-2 py-[5px] text-caption whitespace-nowrap outline-none focus-visible:shadow-focus",
              activo ? "bg-bg-surface text-text-primary shadow-xs" : "text-text-muted",
            )}
          >
            <Icon size={14} aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
