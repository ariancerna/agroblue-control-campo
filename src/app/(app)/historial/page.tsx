import type { Metadata } from "next";
import { Download, Plus } from "lucide-react";
import { AttentionDrawer } from "@/components/historial/attention-drawer";
import { HistoryExplorer } from "@/components/historial/history-explorer";
import { Topbar } from "@/components/layout/topbar";
import { ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { requerirPermiso } from "@/lib/auth";
import { POR_PAGINA, catalogosHistorial, detalleAtencion, leerFiltros, listarHistorial } from "@/lib/data/historial";
import { urlHistorial } from "@/lib/historial-url";
import { puedeEditar } from "@/lib/permisos";

export const metadata: Metadata = { title: "Historial de atenciones · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

export default async function HistorialPage({ searchParams }: PageProps<"/historial">) {
  const [user, params] = await Promise.all([requerirPermiso("historial", "lectura"), searchParams]);
  const filtros = leerFiltros(params);
  const codigo = typeof params.atencion === "string" ? params.atencion : "";

  const [resultado, catalogos, detalle] = await Promise.all([
    listarHistorial(filtros),
    catalogosHistorial(),
    codigo ? detalleAtencion(codigo, user) : null,
  ]);

  const exportar = urlHistorial("/historial/exportar", { ...filtros, pagina: 1 });

  return (
    <>
      <div className={detalle ? "flex flex-col print:hidden" : "flex flex-col"}>
        <Topbar section="Atenciones" page="Historial" />

        <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
          <PageHeader
            overline="Consulta y trazabilidad"
            title="Historial de atenciones"
            description="Consulta cada labor registrada en campo y los insumos utilizados."
            actions={
              <>
                <ButtonAnchor variant="secondary" icon={Download} href={exportar} download>
                  Exportar Excel
                </ButtonAnchor>
                {puedeEditar(user.rol, "atenciones") && (
                  <ButtonLink href="/atenciones" icon={Plus}>
                    Nueva atención
                  </ButtonLink>
                )}
              </>
            }
          />

          <HistoryExplorer
            filas={resultado.filas}
            total={resultado.total}
            completadas={resultado.completadas}
            pagina={resultado.pagina}
            totalPaginas={resultado.totalPaginas}
            porPagina={POR_PAGINA}
            filtros={filtros}
            catalogos={catalogos}
          />
        </main>
      </div>

      {detalle && (
        <AttentionDrawer
          key={detalle.codigo}
          detalle={detalle}
          cerrarHref={urlHistorial("/historial", { ...filtros, pagina: resultado.pagina })}
        />
      )}
    </>
  );
}
