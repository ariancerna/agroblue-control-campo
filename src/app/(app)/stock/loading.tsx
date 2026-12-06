import { CardSkeleton, KpiRowSkeleton, PageSkeleton, TableSkeleton } from "@/components/ui/skeleton";

// Stock en carga: indicadores, inventario y movimientos recientes.
export default function Cargando() {
  return (
    <PageSkeleton acciones={2}>
      <KpiRowSkeleton />
      <div className="flex flex-col items-start gap-5 xl:flex-row">
        <CardSkeleton className="xl:flex-1">
          <TableSkeleton filas={7} columnas={6} />
        </CardSkeleton>
        <CardSkeleton className="xl:w-[340px]" lineas={7} />
      </div>
    </PageSkeleton>
  );
}
