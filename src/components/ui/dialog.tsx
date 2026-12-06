"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { escapeConsumido } from "./use-panel-flotante";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/** Ventana modal accesible (dialog nativo: foco atrapado y cierre con Escape). */
export function Dialog({ open, onClose, title, description, children, footer, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        // El Escape que cierra una lista o un calendario no debe cerrar también el diálogo.
        if (escapeConsumido()) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-[520px] overflow-hidden rounded-lg border border-border-default bg-bg-surface p-0 text-text-primary shadow-elevated backdrop:bg-sidebar-bg/45",
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <header className="flex items-start gap-3 border-b border-border-default px-6 py-5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2 className="text-h3 text-text-primary">{title}</h2>
              {description && <p className="text-caption text-text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-border-default text-text-secondary outline-none focus-visible:shadow-focus"
            >
              <X size={16} aria-hidden />
            </button>
          </header>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <footer className="flex justify-end gap-3 border-t border-border-default px-6 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
