import { CardSkeleton, FieldsSkeleton, PageSkeleton, Skeleton } from "@/components/ui/skeleton";

// Registro de insumos en carga: atención vinculada, líneas de consumo y resumen.
export default function Cargando() {
  return (
    <PageSkeleton acciones={2}>
      <Skeleton className="h-[66px] w-full rounded-lg" />
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <div className="flex w-full min-w-0 flex-col gap-5 xl:flex-1">
          <CardSkeleton>
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-[62px] w-full rounded-md" />
            ))}
          </CardSkeleton>
          <CardSkeleton>
            <FieldsSkeleton total={2} />
          </CardSkeleton>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
          <CardSkeleton lineas={5} />
        </div>
      </div>
    </PageSkeleton>
  );
}
