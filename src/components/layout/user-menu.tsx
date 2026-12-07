"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { cerrarSesion } from "@/app/login/actions";
import { alCerrarSesion } from "@/lib/offline/cerrar-sesion";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { cn } from "@/lib/cn";

const ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-[8px] px-3 py-2 text-left text-small-medium text-text-primary outline-none hover:bg-bg-subtle focus-visible:bg-bg-subtle";

type UserMenuProps = {
  nombre: string;
  rol: string;
  /** Contenido del disparador (avatar, nombre…). */
  children: ReactNode;
  className?: string;
  /** Lado hacia el que se abre el menú. */
  align?: "left" | "right";
};

/** Menú de la cuenta (avatar del usuario): perfil, tema y cierre de sesión (en celulares, la única forma). */
export function UserMenu({ nombre, rol, children, className, align = "right" }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", cerrar);
    document.addEventListener("keydown", cerrar);
    return () => {
      document.removeEventListener("mousedown", cerrar);
      document.removeEventListener("keydown", cerrar);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative shrink-0", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Cuenta de ${nombre}`}
        onClick={() => setOpen((v) => !v)}
        className="flex cursor-pointer items-center gap-2.5 rounded-md text-left outline-none focus-visible:shadow-focus"
      >
        {children}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full z-40 mt-2 flex w-[248px] flex-col rounded-md border border-border-default bg-bg-surface p-1 shadow-elevated",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          <div className="flex flex-col border-b border-border-default px-3 py-2">
            <span className="truncate text-small-medium text-text-primary">{nombre}</span>
            <span className="truncate text-caption text-text-muted">{rol}</span>
          </div>
          <Link href="/perfil" role="menuitem" onClick={() => setOpen(false)} className={cn("mt-1", ITEM)}>
            <UserRound size={16} aria-hidden />
            Mi perfil
          </Link>
          <div className="my-1 flex flex-col gap-1.5 border-y border-border-default px-3 py-2.5">
            <span className="text-caption text-text-muted">Tema</span>
            <ThemeSelector />
          </div>
          <form action={cerrarSesion} onSubmit={alCerrarSesion}>
            <button type="submit" role="menuitem" className={ITEM}>
              <LogOut size={16} aria-hidden />
              Cerrar sesión
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
