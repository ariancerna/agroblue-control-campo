import { FieldsSkeleton, Skeleton } from "@/components/ui/skeleton";

// Registro por pasos (celular) en carga: encabezado con progreso, labores y campos.
export default function Cargando() {
  return (
    <div aria-busy="true" className="flex min-h-screen flex-col bg-bg-surface">
      <span className="sr-only" role="status">
        Cargando…
      </span>
      <div className="flex flex-col gap-4 px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-4">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-[12px]" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="size-10 rounded-[12px]" />
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-1 flex-1 rounded-full" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-5 px-5 py-4">
        <Skeleton className="h-4 w-40" />
        <div className="grid grid-cols-3 gap-2.5">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[64px] rounded-[12px]" />
          ))}
        </div>
        <FieldsSkeleton total={3} columnas={1} />
        <Skeleton className="h-24 w-full rounded-md" />
      </div>
    </div>
  );
}
