import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import type { AtencionReciente } from "@/lib/data/panel";
import { estadoAtencion } from "@/lib/status";

const columns: Column<AtencionReciente>[] = [
  {
    key: "codigo",
    header: "Código",
    className: "w-[70px]",
    cell: (row) => <span className="text-small-medium text-brand-primary">{row.codigo}</span>,
  },
  {
    key: "atencion",
    header: "Atención",
    className: "flex-1",
    cell: (row) => (
      <div className="flex flex-col whitespace-nowrap">
        <span className="text-small-medium text-text-primary">{row.tipo}</span>
        <span className="text-caption text-text-muted">
          {row.ubicacion} · {row.hora}
        </span>
      </div>
    ),
  },
  {
    key: "responsable",
    header: "Responsable",
    className: "w-[160px]",
    cell: (row) => (
      <div className="flex items-center gap-2.5">
        <Avatar name={row.responsable} size="sm" src={row.responsableFoto} />
        <span className="whitespace-nowrap text-small-medium text-text-primary">{row.responsable}</span>
      </div>
    ),
  },
  {
    key: "estado",
    header: "Estado",
    className: "w-[110px]",
    cell: (row) => {
      const estado = estadoAtencion[row.estado];
      return <Badge tone={estado.tone}>{estado.label}</Badge>;
    },
  },
];

export function RecentAttentionsCard({ rows }: { rows: AtencionReciente[] }) {
  return (
    <Card className="w-full min-w-0 gap-3 xl:flex-1">
      <CardHeader
        title="Últimas atenciones"
        description="Registradas hoy en campo"
        action={
          <Link
            href="/historial"
            className="inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-small-medium text-brand-primary outline-none focus-visible:shadow-focus"
          >
            <ChevronRight size={16} aria-hidden />
            Ver historial
          </Link>
        }
      />
      <div className="w-full overflow-x-auto">
        <DataTable
          className="min-w-[560px]"
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.codigo}
          getRowHref={(row) => `/historial?atencion=${row.codigo}`}
          emptyMessage="Aún no hay atenciones registradas hoy."
        />
      </div>
    </Card>
  );
}
