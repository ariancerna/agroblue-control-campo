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

/**
 * Sistema / Claro / Oscuro. La elección se guarda en este equipo.
 * `compacto`: solo íconos (pantallas sin sesión, como el inicio de sesión).
 */
export function ThemeSelector({ className, compacto = false }: { className?: string; compacto?: boolean }) {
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
            aria-label={compacto ? `Tema ${label.toLowerCase()}` : undefined}
            title={compacto ? `Tema ${label.toLowerCase()}` : undefined}
            onClick={() => elegirTema(value)}
            className={cn(
              "flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-caption whitespace-nowrap outline-none focus-visible:shadow-focus",
              compacto ? "size-8" : "flex-1 px-2 py-[5px]",
              activo ? "bg-bg-surface text-text-primary shadow-xs" : "text-text-muted",
            )}
          >
            {/* shrink-0: en espacios angostos el texto no debe aplastar el ícono. */}
            <Icon size={compacto ? 16 : 14} className="shrink-0" aria-hidden />
            {!compacto && label}
          </button>
        );
      })}
    </div>
  );
}
