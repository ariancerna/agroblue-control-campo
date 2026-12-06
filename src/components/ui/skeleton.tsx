import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Bloque de carga: ocupa el lugar del contenido mientras llegan los datos. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-skeleton rounded-[6px] bg-border-default", className)} />;
}

/** Barra superior en carga (ruta, buscador, notificaciones y cuenta). */
export function TopbarSkeleton() {
  return (
    <div className="flex h-[68px] shrink-0 items-center gap-4 border-b border-border-default bg-bg-surface px-4 md:px-8">
      <Skeleton className="h-4 w-44" />
      <span className="flex-1" />
      <Skeleton className="hidden h-[38px] w-[300px] rounded-md md:block" />
      <Skeleton className="size-[38px] rounded-md" />
      <Skeleton className="size-9 rounded-full" />
      <div className="hidden flex-col gap-1.5 md:flex">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

/** Encabezado de página en carga: sobretítulo, título, descripción y acciones. */
export function HeaderSkeleton({ acciones = 2 }: { acciones?: number }) {
  return (
    <div className="flex w-full flex-col gap-3 md:flex-row md:items-end">
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-8 w-full max-w-[360px]" />
        <Skeleton className="h-4 w-full max-w-[460px]" />
      </div>
      {acciones > 0 && (
        <div className="flex gap-3">
          {Array.from({ length: acciones }, (_, i) => (
            <Skeleton key={i} className="h-11 w-40 rounded-md" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Tarjeta KPI en carga. */
export function KpiSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 rounded-lg border border-border-default bg-bg-surface p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="size-9 rounded-[10px]" />
      </div>
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-5 w-40" />
    </div>
  );
}

export function KpiRowSkeleton({ total = 4 }: { total?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
      {Array.from({ length: total }, (_, i) => (
        <KpiSkeleton key={i} />
      ))}
    </div>
  );
}

/** Tarjeta en carga con encabezado; el cuerpo es el contenido indicado o líneas genéricas. */
export function CardSkeleton({ className, children, lineas = 4 }: { className?: string; children?: ReactNode; lineas?: number }) {
  return (
    <div className={cn("flex w-full flex-col gap-5 rounded-lg border border-border-default bg-bg-surface p-6", className)}>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-56" />
      </div>
      {children ?? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: lineas }, (_, i) => (
            <Skeleton key={i} className={cn("h-4", i % 3 === 2 ? "w-2/3" : "w-full")} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Filas de una tabla en carga. */
export function TableSkeleton({ filas = 6, columnas = 5 }: { filas?: number; columnas?: number }) {
  return (
    <div className="flex w-full flex-col">
      <Skeleton className="mb-2 h-9 w-full rounded-[8px] opacity-60" />
      {Array.from({ length: filas }, (_, f) => (
        <div key={f} className="flex items-center gap-4 border-b border-border-default py-3.5 last:border-b-0">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
          {Array.from({ length: columnas - 2 }, (_, c) => (
            <Skeleton key={c} className="hidden h-3.5 w-20 md:block" />
          ))}
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Campos de formulario en carga (etiqueta y control). */
export function FieldsSkeleton({ total = 4, columnas = 2 }: { total?: number; columnas?: 1 | 2 }) {
  return (
    <div className={cn("grid w-full grid-cols-1 gap-4", columnas === 2 && "sm:grid-cols-2")}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-[46px] w-full rounded-md" />
        </div>
      ))}
    </div>
  );
}

/** Estructura de una pantalla del área privada en carga. */
export function PageSkeleton({ acciones = 2, children }: { acciones?: number; children: ReactNode }) {
  return (
    <div aria-busy="true" className="flex min-w-0 flex-col">
      <span className="sr-only" role="status">
        Cargando…
      </span>
      <TopbarSkeleton />
      <div className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <HeaderSkeleton acciones={acciones} />
        {children}
      </div>
    </div>
  );
}
