import { CardSkeleton, FieldsSkeleton, PageSkeleton, Skeleton } from "@/components/ui/skeleton";

// Registro de atenciones en carga: pasos, formulario y resumen lateral.
export default function Cargando() {
  return (
    <PageSkeleton acciones={2}>
      <Skeleton className="h-[66px] w-full rounded-lg" />
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          <FieldsSkeleton total={2} />
          <div className="flex flex-wrap gap-2.5">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-32 rounded-md" />
            ))}
          </div>
          <FieldsSkeleton total={4} />
          <Skeleton className="h-28 w-full rounded-md" />
        </CardSkeleton>
        <div className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
          <CardSkeleton lineas={6} />
          <CardSkeleton lineas={2} />
        </div>
      </div>
    </PageSkeleton>
  );
}
