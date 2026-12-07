"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Ellipsis, Funnel } from "lucide-react";
import { PeriodField, type Periodo } from "@/components/historial/period-field";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Field } from "@/components/ui/field";
import { FilterChip } from "@/components/ui/filter-chip";
import { Pagination } from "@/components/ui/pagination";
import { cn } from "@/lib/cn";
import type { FilaHistorial, FiltrosHistorial } from "@/lib/data/historial";
import { formatDayTime, formatPeriodLabel } from "@/lib/format";
import { urlHistorial } from "@/lib/historial-url";
import { estadoAtencion, type EstadoAtencion } from "@/lib/status";

const estadosFiltrables: EstadoAtencion[] = ["COMPLETADA", "PENDIENTE", "EN_PROCESO", "EN_REVISION"];

const columns: Column<FilaHistorial>[] = [
  {
    key: "codigo",
    header: "Código",
    className: "w-[76px]",
    cell: (row) => <span className="whitespace-nowrap text-small-medium text-brand-primary">{row.codigo}</span>,
  },
  {
    key: "fecha",
    header: "Fecha",
    className: "w-[100px]",
    cell: (row) => (
      <span className="whitespace-nowrap text-small-regular text-text-secondary">{formatDayTime(row.fecha)}</span>
    ),
  },
  {
    key: "atencion",
    header: "Atención",
    className: "min-w-px flex-1",
    cell: (row) => (
      <div className="flex min-w-0 flex-col whitespace-nowrap">
        <span className="text-small-medium text-text-primary">{row.tipo}</span>
        <span className="truncate text-caption text-text-muted" title={row.labor}>
          {row.labor}
        </span>
      </div>
    ),
  },
  {
    key: "ubicacion",
    header: "Ubicación",
    className: "w-[120px]",
    cell: (row) => (
      <span className="whitespace-nowrap text-small-regular text-text-secondary">
        {row.sector} · L{row.lote}
      </span>
    ),
  },
  {
    key: "responsable",
    header: "Responsable",
    className: "w-[160px]",
    cell: (row) => (
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar name={row.responsable} size="sm" src={row.responsableFoto} />
        <span className="truncate whitespace-nowrap text-small-medium text-text-primary">{row.responsable}</span>
      </div>
    ),
  },
  {
    key: "insumos",
    header: "Insumos",
    className: "w-[150px]",
    cell: (row) => (
      <span className="truncate whitespace-nowrap text-small-regular text-text-secondary" title={row.insumo ?? undefined}>
        {row.insumo ?? "—"}
      </span>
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
  {
    key: "acciones",
    header: "​",
    className: "w-5",
    cell: () => <Ellipsis size={18} className="shrink-0 text-text-muted" aria-hidden />,
  },
];

type HistoryExplorerProps = {
  filas: FilaHistorial[];
  total: number;
  completadas: number;
  pagina: number;
  totalPaginas: number;
  porPagina: number;
  filtros: FiltrosHistorial;
  catalogos: { sectores: string[]; tipos: string[]; responsables: { valor: string; nombre: string }[] };
};

export function HistoryExplorer({
  filas,
  total,
  completadas,
  pagina,
  totalPaginas,
  porPagina,
  filtros,
  catalogos,
}: HistoryExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [cargando, iniciar] = useTransition();
  const [busqueda, setBusqueda] = useState(filtros.q);
  const [masFiltros, setMasFiltros] = useState(Boolean(filtros.responsable || filtros.origen));
  const primeraVez = useRef(true);

  const navegar = (cambios: Partial<FiltrosHistorial>) => {
    const siguiente = { ...filtros, pagina: 1, ...cambios };
    iniciar(() => router.replace(urlHistorial(pathname, siguiente), { scroll: false }));
  };

  // La búsqueda se aplica al dejar de escribir.
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    const t = setTimeout(() => {
      if (busqueda.trim() !== filtros.q) navegar({ q: busqueda.trim() });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo reacciona al texto escrito
  }, [busqueda]);

  const periodo: Periodo | null = filtros.desde && filtros.hasta ? { desde: filtros.desde, hasta: filtros.hasta } : null;
  const nombreResponsable = catalogos.responsables.find((r) => r.valor === filtros.responsable)?.nombre;

  const activos = [
    periodo && {
      key: "periodo",
      label: formatPeriodLabel(periodo.desde, periodo.hasta),
      quitar: () => navegar({ desde: "", hasta: "" }),
    },
    filtros.sector && { key: "sector", label: filtros.sector, quitar: () => navegar({ sector: "" }) },
    filtros.tipo && { key: "tipo", label: filtros.tipo, quitar: () => navegar({ tipo: "" }) },
    filtros.estado && {
      key: "estado",
      label: estadoAtencion[filtros.estado].label,
      quitar: () => navegar({ estado: "" }),
    },
    filtros.responsable && {
      key: "responsable",
      label: nombreResponsable ?? filtros.responsable,
      quitar: () => navegar({ responsable: "" }),
    },
    filtros.origen && {
      key: "origen",
      label: filtros.origen === "MOVIL" ? "App móvil" : "Sistema web",
      quitar: () => navegar({ origen: "" }),
    },
  ].filter((chip) => !!chip);

  const inicio = (pagina - 1) * porPagina;

  return (
    <>
      <section className="flex w-full flex-col gap-3.5 rounded-lg border border-border-default bg-bg-surface p-4 md:p-5">
        <div className="flex w-full flex-wrap items-end gap-3 xl:flex-nowrap">
          <div className="w-full min-w-px xl:flex-1">
            <Field
              type="search"
              aria-label="Buscar"
              placeholder="Buscar código o labor…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <PeriodField
            label="Periodo"
            value={periodo}
            onChange={(p) => navegar({ desde: p?.desde ?? "", hasta: p?.hasta ?? "" })}
            className="w-full shrink-0 sm:w-[200px]"
          />
          <div className="w-[calc(50%-6px)] shrink-0 sm:w-[150px]">
            <Field type="select" label="Sector" value={filtros.sector} onChange={(e) => navegar({ sector: e.target.value })}>
              <option value="">Todos</option>
              {catalogos.sectores.map((sector) => (
                <option key={sector} value={sector}>
                  {sector}
                </option>
              ))}
            </Field>
          </div>
          <div className="w-[calc(50%-6px)] shrink-0 sm:w-[170px]">
            <Field type="select" label="Tipo de atención" value={filtros.tipo} onChange={(e) => navegar({ tipo: e.target.value })}>
              <option value="">Todos los tipos</option>
              {catalogos.tipos.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </Field>
          </div>
          <div className="w-[calc(50%-6px)] shrink-0 sm:w-[130px]">
            <Field
              type="select"
              label="Estado"
              value={filtros.estado}
              onChange={(e) => navegar({ estado: e.target.value as FiltrosHistorial["estado"] })}
            >
              <option value="">Todos</option>
              {estadosFiltrables.map((estado) => (
                <option key={estado} value={estado}>
                  {estadoAtencion[estado].label}
                </option>
              ))}
            </Field>
          </div>
          <Button variant="secondary" icon={Funnel} aria-expanded={masFiltros} onClick={() => setMasFiltros((v) => !v)}>
            Más filtros
          </Button>
        </div>

        {masFiltros && (
          <div className="flex w-full flex-wrap items-end gap-3">
            <div className="w-full shrink-0 sm:w-[220px]">
              <Field
                type="select"
                label="Responsable"
                value={filtros.responsable}
                onChange={(e) => navegar({ responsable: e.target.value })}
              >
                <option value="">Todos</option>
                {catalogos.responsables.map((r) => (
                  <option key={r.valor} value={r.valor}>
                    {r.nombre}
                  </option>
                ))}
              </Field>
            </div>
            <div className="w-full shrink-0 sm:w-[170px]">
              <Field
                type="select"
                label="Origen del registro"
                value={filtros.origen}
                onChange={(e) => navegar({ origen: e.target.value as FiltrosHistorial["origen"] })}
              >
                <option value="">Todos</option>
                <option value="WEB">Sistema web</option>
                <option value="MOVIL">App móvil</option>
              </Field>
            </div>
          </div>
        )}

        {activos.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-caption text-text-muted">Filtros activos:</span>
            {activos.map((chip) => (
              <FilterChip key={chip.key} label={chip.label} onRemove={chip.quitar} />
            ))}
            <button
              type="button"
              onClick={() => {
                setBusqueda("");
                navegar({ q: "", desde: "", hasta: "", sector: "", tipo: "", estado: "", responsable: "", origen: "" });
              }}
              className="cursor-pointer rounded-sm text-caption text-text-secondary outline-none focus-visible:shadow-focus"
            >
              Limpiar todo
            </button>
          </div>
        )}
      </section>

      <Card className={cn("w-full gap-3.5 transition-opacity", cargando && "opacity-60")}>
        <CardHeader
          title="Atenciones registradas"
          description={`${total} ${total === 1 ? "resultado" : "resultados"} · ordenados por fecha más reciente`}
          className="flex-wrap"
          action={
            <div className="flex gap-3">
              <Badge tone="success" className="shrink-0">
                {completadas} completadas
              </Badge>
              <Badge tone="warning" className="shrink-0">
                {total - completadas} pendientes
              </Badge>
            </div>
          }
        />

        {filas.length > 0 ? (
          <div className="w-full overflow-x-auto">
            <DataTable
              className="min-w-[980px]"
              columns={columns}
              rows={filas}
              getRowKey={(row) => row.codigo}
              getRowHref={(row) => urlHistorial(pathname, { ...filtros, pagina, atencion: row.codigo })}
            />
          </div>
        ) : (
          <p className="w-full py-10 text-center text-small-regular text-text-muted">
            No hay atenciones que coincidan con los filtros.
          </p>
        )}

        <div className="flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-2">
          <p className="min-w-px flex-1 text-small-regular text-text-muted">
            {total > 0 ? `Mostrando ${inicio + 1}–${inicio + filas.length} de ${total} atenciones` : "Mostrando 0 de 0 atenciones"}
          </p>
          <Pagination page={pagina} totalPages={totalPaginas} onPageChange={(p) => navegar({ pagina: p })} />
        </div>
      </Card>
    </>
  );
}
