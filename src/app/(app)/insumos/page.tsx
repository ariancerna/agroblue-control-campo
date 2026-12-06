import type { Metadata } from "next";
import { ConsumptionForm } from "@/components/insumos/consumption-form";
import { Topbar } from "@/components/layout/topbar";
import { requerirPermiso } from "@/lib/auth";
import { almacenerosActivos, atencionesVinculables, atencionPorCodigo, insumosDisponibles } from "@/lib/data/insumos";
import { hoyIso } from "@/lib/fechas";

export const metadata: Metadata = { title: "Registro de insumos · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

export default async function InsumosPage({ searchParams }: PageProps<"/insumos">) {
  const [, params] = await Promise.all([requerirPermiso("insumos", "edita"), searchParams]);
  const codigo = typeof params.atencion === "string" ? params.atencion : "";

  const [insumos, atenciones, almaceneros, atencion] = await Promise.all([
    insumosDisponibles(),
    atencionesVinculables(),
    almacenerosActivos(),
    codigo ? atencionPorCodigo(codigo) : null,
  ]);

  return (
    <>
      <Topbar section="Insumos" page="Registrar consumo" />

      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <ConsumptionForm
          insumos={insumos}
          atencionInicial={atencion}
          atenciones={atenciones}
          almaceneros={almaceneros}
          hoy={hoyIso()}
          aviso={atencion && params.nueva ? `Atención ${atencion.codigo} guardada. Registra ahora los insumos utilizados.` : undefined}
        />
      </main>
    </>
  );
}
