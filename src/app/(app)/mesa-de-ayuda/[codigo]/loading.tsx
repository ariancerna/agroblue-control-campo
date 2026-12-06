import { CardSkeleton, PageSkeleton, Skeleton } from "@/components/ui/skeleton";

// Detalle de ticket en carga: ciclo de vida, actividad y datos del ticket.
export default function Cargando() {
  return (
    <PageSkeleton acciones={2}>
      <Skeleton className="h-[86px] w-full rounded-lg" />
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-16 w-full rounded-md" />
              </div>
            </div>
          ))}
        </CardSkeleton>
        <div className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
          <CardSkeleton lineas={6} />
          <CardSkeleton lineas={3} />
        </div>
      </div>
    </PageSkeleton>
  );
}
