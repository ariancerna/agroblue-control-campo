"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, Info, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type Tono = "success" | "error" | "info";
type Aviso = { id: number; tono: Tono; titulo: string; descripcion?: string };

// Almacén mínimo fuera de React: cualquier componente puede avisar, y el aviso
// sobrevive a la navegación porque el contenedor vive en el layout raíz.
let avisos: Aviso[] = [];
let siguiente = 1;
const oyentes = new Set<() => void>();
const emitir = () => oyentes.forEach((o) => o());
const suscribir = (o: () => void) => {
  oyentes.add(o);
  return () => oyentes.delete(o);
};

function agregar(tono: Tono, titulo: string, descripcion?: string) {
  avisos = [...avisos.slice(-2), { id: siguiente++, tono, titulo, descripcion }];
  emitir();
}

function quitar(id: number) {
  avisos = avisos.filter((a) => a.id !== id);
  emitir();
}

/** Avisos breves de confirmación: `toast.success("Usuario creado", "dparedes ya puede ingresar")`. */
export const toast = {
  success: (titulo: string, descripcion?: string) => agregar("success", titulo, descripcion),
  error: (titulo: string, descripcion?: string) => agregar("error", titulo, descripcion),
  info: (titulo: string, descripcion?: string) => agregar("info", titulo, descripcion),
};

const ICONO: Record<Tono, { icon: LucideIcon; className: string }> = {
  success: { icon: CircleCheck, className: "bg-accent-leaf-soft text-accent-leaf" },
  error: { icon: CircleAlert, className: "bg-status-danger-soft text-status-danger" },
  info: { icon: Info, className: "bg-status-info-soft text-status-info" },
};

const DURACION = 4500;

function Toast({ aviso }: { aviso: Aviso }) {
  const [pausado, setPausado] = useState(false);
  const restante = useRef(DURACION);
  const { icon: Icon, className } = ICONO[aviso.tono];

  useEffect(() => {
    if (pausado) return;
    const inicio = Date.now();
    const t = setTimeout(() => quitar(aviso.id), restante.current);
    return () => {
      clearTimeout(t);
      restante.current -= Date.now() - inicio;
    };
  }, [pausado, aviso.id]);

  return (
    <li
      role={aviso.tono === "error" ? "alert" : "status"}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      className="pointer-events-auto flex w-full animate-toast-in items-start gap-3 rounded-md border border-border-default bg-bg-surface p-3.5 shadow-elevated"
    >
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[8px]", className)}>
        <Icon size={16} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1.5">
        <p className="text-small-medium text-text-primary">{aviso.titulo}</p>
        {aviso.descripcion && <p className="text-caption text-text-muted">{aviso.descripcion}</p>}
      </div>
      <button
        type="button"
        onClick={() => quitar(aviso.id)}
        aria-label="Cerrar aviso"
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-text-muted outline-none hover:bg-bg-subtle focus-visible:shadow-focus"
      >
        <X size={14} aria-hidden />
      </button>
    </li>
  );
}

/** Contenedor de avisos: abajo a la derecha en escritorio; sobre la barra inferior en celulares. */
export function Toaster() {
  const lista = useSyncExternalStore(suscribir, () => avisos, () => avisos);
  return (
    <ol
      aria-label="Avisos"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+104px)] z-[60] flex flex-col gap-2.5 sm:left-auto sm:w-[360px] lg:right-6 lg:bottom-6"
    >
      {lista.map((a) => (
        <Toast key={a.id} aviso={a} />
      ))}
    </ol>
  );
}
