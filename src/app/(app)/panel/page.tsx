import type { Metadata } from "next";
import {
  Calendar,
  ClipboardList,
  Download,
  Package,
  Plus,
  TriangleAlert,
} from "lucide-react";
import { Topbar } from "@/components/layout/topbar";
import { MobileHome } from "@/components/movil/mobile-home";
import { AlertsCard } from "@/components/panel/alerts-card";
import { RecentAttentionsCard } from "@/components/panel/recent-attentions-card";
import { TypeDistributionCard } from "@/components/panel/type-distribution-card";
import { WeeklyChartCard } from "@/components/panel/weekly-chart-card";
import { ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { KpiCard } from "@/components/ui/kpi-card";
import { PageHeader } from "@/components/ui/page-header";
import { requerirUsuario } from "@/lib/auth";
import { inicioMovil } from "@/lib/data/movil";
import { obtenerPanel } from "@/lib/data/panel";
import { db } from "@/lib/db";
import { fechaRelativa } from "@/lib/fechas";
import { formatLongDate } from "@/lib/format";
import { puedeEditar, puedeVer } from "@/lib/permisos";

export const metadata: Metadata = { title: "Panel general · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

export default async function PanelPage({ searchParams }: PageProps<"/panel">) {
  const [user, params] = await Promise.all([requerirUsuario(), searchParams]);
  const [panel, movil, notificaciones] = await Promise.all([
    obtenerPanel(user),
    inicioMovil(user),
    db.notificacion.findMany({
      where: { usuarioId: user.id, leida: false },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);
  const { atencionesDia, atencionesMes, insumosHoy, stockBajo } = panel.kpis;
  const sinPermiso = params["sin-permiso"] && (
    <Callout
      icon={TriangleAlert}
      title="No tienes acceso a ese módulo"
      description="Tu perfil no incluye esa sección. Si la necesitas, solicítalo a la Mesa de ayuda."
    />
  );

  return (
    <>
      {/* Celulares: inicio de la app móvil. */}
      <MobileHome
        usuario={user}
        sector={movil.sector}
        resumen={movil.resumen}
        atenciones={movil.atenciones}
        notificaciones={notificaciones.map((n) => ({
          id: n.id,
          titulo: n.titulo,
          mensaje: n.mensaje,
          enlace: n.enlace,
          hace: fechaRelativa(n.createdAt),
        }))}
        puedeRegistrarAtencion={puedeEditar(user.rol, "atenciones")}
        puedeRegistrarInsumos={puedeEditar(user.rol, "insumos")}
      >
        {sinPermiso}
      </MobileHome>

      {/* Escritorio: panel general. */}
      <div className="hidden min-w-0 flex-col lg:flex">
        <Topbar section="Operación agrícola" page="Panel general" />

        <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
          {sinPermiso}

          <PageHeader
            overline={formatLongDate(panel.fecha)}
            title={`Buen día, ${user.nombres}`}
            description="Así va la operación en el Fundo Villa Alegre · Campaña arándano 2026"
            actions={
              <>
                {puedeVer(user.rol, "historial") && (
                  <ButtonAnchor
                    variant="secondary"
                    icon={Download}
                    href={`/historial/exportar?desde=${panel.inicioMes}&hasta=${panel.hoy}`}
                    download
                  >
                    Exportar
                  </ButtonAnchor>
                )}
                {puedeEditar(user.rol, "atenciones") && (
                  <ButtonLink href="/atenciones" icon={Plus}>
                    Nueva atención
                  </ButtonLink>
                )}
              </>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
            <KpiCard
              tone="brand"
              icon={ClipboardList}
              label="Atenciones del día"
              {...atencionesDia}
            />
            <KpiCard
              tone="info"
              icon={Calendar}
              label="Atenciones del mes"
              {...atencionesMes}
            />
            <KpiCard
              tone="leaf"
              icon={Package}
              label="Insumos consumidos hoy"
              {...insumosHoy}
            />
            <KpiCard
              tone="warning"
              icon={TriangleAlert}
              label="Insumos con stock bajo"
              {...stockBajo}
            />
          </div>

          <div className="flex flex-col items-start gap-5 xl:flex-row">
            <WeeklyChartCard graficos={panel.graficos} />
            <TypeDistributionCard
              items={panel.distribucion}
              mes={panel.mesDistribucion}
              verReportes={puedeVer(user.rol, "reportes")}
            />
          </div>

          <div className="flex flex-col items-start gap-5 xl:flex-row">
            <RecentAttentionsCard rows={panel.recientes} />
            <AlertsCard alertas={panel.alertas} nuevas={panel.alertasNuevas} />
          </div>
        </main>
      </div>
    </>
  );
}
