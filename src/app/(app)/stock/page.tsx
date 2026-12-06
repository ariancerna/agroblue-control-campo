import type { Metadata } from "next";
import { Topbar } from "@/components/layout/topbar";
import { StockScreen } from "@/components/stock/stock-screen";
import { requerirPermiso } from "@/lib/auth";
import { kardex, obtenerStock, solicitudesReposicion, type NivelStock } from "@/lib/data/stock";

export const metadata: Metadata = { title: "Stock de insumos · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

const texto = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

export default async function StockPage({ searchParams }: PageProps<"/stock">) {
  const [user, params] = await Promise.all([requerirPermiso("stock", "lectura"), searchParams]);
  const nivel = texto(params.nivel) as NivelStock;
  const filtros = {
    q: texto(params.q).slice(0, 60),
    nivel: ["critico", "bajo", "disponible"].includes(nivel) ? nivel : ("" as const),
    categoria: texto(params.categoria),
  };

  const [datos, solicitudes, movimientos] = await Promise.all([obtenerStock(filtros), solicitudesReposicion(), kardex()]);

  return (
    <>
      <Topbar section="Gestión" page="Stock de insumos" />
      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <StockScreen
          datos={datos}
          filtros={filtros}
          solicitudes={solicitudes}
          kardex={movimientos}
          puedeEditar={user.nivel === "edita"}
          abrirSolicitudes={Boolean(params.solicitudes)}
        />
      </main>
    </>
  );
}
