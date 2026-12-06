import { CardSkeleton, PageSkeleton, Skeleton, TableSkeleton } from "@/components/ui/skeleton";

// Usuarios y permisos en carga: roles, lista de usuarios y matriz de permisos.
export default function Cargando() {
  return (
    <PageSkeleton acciones={2}>
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-lg border border-border-default bg-bg-surface p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="size-9 rounded-[10px]" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          <TableSkeleton filas={7} columnas={5} />
        </CardSkeleton>
        <CardSkeleton className="xl:w-[390px]" lineas={7} />
      </div>
    </PageSkeleton>
  );
}
