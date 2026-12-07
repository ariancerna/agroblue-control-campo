import { CardSkeleton, FieldsSkeleton, PageSkeleton, Skeleton } from "@/components/ui/skeleton";

// Mi perfil en carga: datos de la cuenta, contraseña y apariencia.
export default function Cargando() {
  return (
    <PageSkeleton acciones={0}>
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          <div className="flex items-center gap-4">
            <Skeleton className="size-20 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <div className="flex flex-col gap-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className={i % 2 ? "h-4 w-1/2" : "h-4 w-2/3"} />
            ))}
          </div>
        </CardSkeleton>
        <div className="flex w-full flex-col gap-5 xl:w-[420px]">
          <CardSkeleton>
            <FieldsSkeleton total={3} columnas={1} />
          </CardSkeleton>
          <CardSkeleton lineas={1} />
        </div>
      </div>
    </PageSkeleton>
  );
}
