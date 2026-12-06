import type { Metadata } from "next";
import { Check, ClipboardList, Clock, Download, Package } from "lucide-react";
import { Topbar } from "@/components/layout/topbar";
import { ConsumptionCard } from "@/components/reportes/consumption-card";
import { PrintButton } from "@/components/reportes/print-button";
import { ReportToolbar } from "@/components/reportes/report-toolbar";
import { SectorBarsCard } from "@/components/reportes/sector-bars-card";
import { TrendChartCard } from "@/components/reportes/trend-chart-card";
import { TypeDonutCard } from "@/components/reportes/type-donut-card";
import { ButtonAnchor } from "@/components/ui/button";
import { KpiCard } from "@/components/ui/kpi-card";
import { PageHeader } from "@/components/ui/page-header";
import { requerirPermiso } from "@/lib/auth";
import { leerFiltrosReporte, obtenerReporte, opcionesPeriodo } from "@/lib/data/reportes";
import { urlReporte } from "@/lib/reportes-url";

export const metadata: Metadata = { title: "Reportes · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

export default async function ReportesPage({ searchParams }: PageProps<"/reportes">) {
  const [, params] = await Promise.all([requerirPermiso("reportes", "lectura"), searchParams]);
  const filtros = leerFiltrosReporte(params);
  const reporte = await obtenerReporte(filtros);
  const { total, cumplimiento, insumos, tiempo } = reporte.kpis;

  return (
    <>
      <Topbar section="Análisis" page="Reportes de operación" />

      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <PageHeader
          overline="Análisis y toma de decisiones"
          title="Reportes de operación"
          description="Indicadores diarios, semanales y mensuales de atenciones e insumos."
          actions={
            <div className="flex flex-wrap items-center gap-3 print:hidden">
              <PrintButton>Descargar PDF</PrintButton>
              <ButtonAnchor icon={Download} href={urlReporte("/reportes/exportar", filtros, reporte.hoy)} download>
                Exportar Excel
              </ButtonAnchor>
            </div>
          }
        />

        <ReportToolbar
          filtros={filtros}
          etiquetaPeriodo={reporte.periodo}
          opcionesPeriodo={opcionesPeriodo(filtros.periodo, reporte.hoy)}
          sectores={reporte.catalogos.sectores}
          tipos={reporte.catalogos.tipos}
          hoy={reporte.hoy}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
          <KpiCard tone="brand" icon={ClipboardList} label="Total de atenciones" {...total} />
          <KpiCard tone="leaf" icon={Check} label="Cumplimiento del plan" {...cumplimiento} />
          <KpiCard tone="info" icon={Package} label="Insumos consumidos" {...insumos} />
          <KpiCard tone="warning" icon={Clock} label="Tiempo prom. por atención" {...tiempo} />
        </div>

        <div className="flex flex-col items-start gap-5 xl:flex-row">
          <TrendChartCard {...reporte.grafico} />
          <TypeDonutCard {...reporte.tipos} />
        </div>

        <div className="flex flex-col items-start gap-5 xl:flex-row">
          <ConsumptionCard insumos={reporte.consumo} />
          <SectorBarsCard periodo={reporte.periodo} sectores={reporte.sectores} destacado={filtros.sector} />
        </div>

        <p className="flex items-center gap-2 text-caption text-text-muted">
          <Clock size={14} className="shrink-0" aria-hidden />
          {reporte.actualizado}
        </p>
      </main>
    </>
  );
}
