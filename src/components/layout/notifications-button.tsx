"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { marcarNotificacionesLeidas } from "@/app/(app)/notificaciones-actions";

export type NotificacionResumen = {
  id: string;
  titulo: string;
  mensaje: string;
  enlace: string | null;
  hace: string;
};

/** Campana con las notificaciones sin leer del usuario (barra superior o encabezado móvil). */
export function NotificationsButton({ items, variant = "default" }: { items: NotificacionResumen[]; variant?: "default" | "hero" }) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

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

  const abrir = (item: NotificacionResumen) => {
    setOpen(false);
    startTransition(async () => {
      await marcarNotificacionesLeidas(item.id);
      if (item.enlace) router.push(item.enlace);
    });
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={items.length ? `Notificaciones (${items.length} sin leer)` : "Notificaciones"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={
          variant === "hero"
            ? "relative flex size-[42px] cursor-pointer items-center justify-center rounded-[12px] bg-text-on-brand/10 text-text-on-brand outline-none focus-visible:shadow-focus"
            : "relative flex size-[38px] cursor-pointer items-center justify-center rounded-md border border-border-default text-text-secondary outline-none focus-visible:shadow-focus"
        }
      >
        <Bell size={variant === "hero" ? 20 : 18} aria-hidden />
        {items.length > 0 && (
          <span
            className={
              variant === "hero"
                ? "absolute top-2.5 left-6 size-2 rounded-full bg-status-danger"
                : "absolute top-2 left-[22px] size-2 rounded-full border-2 border-bg-surface bg-status-danger"
            }
          />
        )}
      </button>

      {open && (
        <div className="absolute top-full right-0 z-30 mt-2 flex w-[340px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-border-default bg-bg-surface shadow-elevated">
          <div className="flex items-center gap-3 border-b border-border-default px-4 py-3">
            <p className="min-w-0 flex-1 text-h3 text-text-primary">Notificaciones</p>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => startTransition(() => marcarNotificacionesLeidas())}
                className="cursor-pointer text-caption text-brand-primary outline-none"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-small-regular text-text-muted">No tienes notificaciones nuevas.</p>
          ) : (
            <ul className="flex max-h-[360px] flex-col overflow-y-auto">
              {items.map((item) => (
                <li key={item.id} className="border-b border-border-default last:border-b-0">
                  <button
                    type="button"
                    onClick={() => abrir(item)}
                    className="flex w-full cursor-pointer flex-col gap-0.5 px-4 py-3 text-left outline-none hover:bg-bg-subtle focus-visible:bg-bg-subtle"
                  >
                    <span className="text-small-medium text-text-primary">{item.titulo}</span>
                    <span className="text-caption text-text-muted">{item.mensaje}</span>
                    <span className="text-caption text-text-muted">{item.hace}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
