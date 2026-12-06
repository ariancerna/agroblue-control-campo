import { CardSkeleton, FieldsSkeleton, PageSkeleton, TableSkeleton } from "@/components/ui/skeleton";

// Historial en carga: filtros y tabla de atenciones.
export default function Cargando() {
  return (
    <PageSkeleton acciones={1}>
      <CardSkeleton>
        <FieldsSkeleton total={4} />
      </CardSkeleton>
      <CardSkeleton>
        <TableSkeleton filas={8} columnas={6} />
      </CardSkeleton>
    </PageSkeleton>
  );
}
