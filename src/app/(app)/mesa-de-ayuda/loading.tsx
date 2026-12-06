import { CardSkeleton, FieldsSkeleton, KpiRowSkeleton, PageSkeleton, TableSkeleton } from "@/components/ui/skeleton";

// Mesa de ayuda en carga: indicadores, tickets y formulario de nuevo ticket.
export default function Cargando() {
  return (
    <PageSkeleton acciones={2}>
      <KpiRowSkeleton />
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          <TableSkeleton filas={6} />
        </CardSkeleton>
        <div className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
          <CardSkeleton>
            <FieldsSkeleton total={4} columnas={1} />
          </CardSkeleton>
          <CardSkeleton lineas={3} />
        </div>
      </div>
    </PageSkeleton>
  );
}
