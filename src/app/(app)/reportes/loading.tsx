import { CardSkeleton, KpiRowSkeleton, PageSkeleton, Skeleton, TableSkeleton } from "@/components/ui/skeleton";

// Reportes en carga: filtros, indicadores y gráficos.
export default function Cargando() {
  return (
    <PageSkeleton acciones={2}>
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 w-[262px] rounded-md" />
        <span className="hidden flex-1 lg:block" />
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-44 rounded-md" />
        ))}
      </div>
      <KpiRowSkeleton />
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          <Skeleton className="h-56 w-full rounded-md" />
        </CardSkeleton>
        <CardSkeleton className="xl:w-[380px]">
          <div className="flex items-center gap-6">
            <Skeleton className="size-36 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-3">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-3.5 w-full" />
              ))}
            </div>
          </div>
        </CardSkeleton>
      </div>
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          <TableSkeleton filas={5} />
        </CardSkeleton>
        <CardSkeleton className="xl:w-[380px]" lineas={4} />
      </div>
    </PageSkeleton>
  );
}
