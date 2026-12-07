import { Suspense } from "react";
import Image from "next/image";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/cn";
import { obtenerResumenDelDia } from "@/lib/data/resumen";

export function BrandPanel() {
  return (
    <section className="relative isolate hidden shrink-0 flex-col items-start overflow-hidden bg-brand-night px-12 py-12 lg:flex lg:w-1/2 xl:w-[56%] xl:px-16 xl:py-14">
      {/* Foto del fundo con el color de la marca encima para que el texto se lea. */}
      <Image
        src="/login/campo-arandanos.jpg"
        alt=""
        fill
        priority
        sizes="(min-width: 1280px) 56vw, 50vw"
        className="-z-10 object-cover object-[30%_center]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-brand-dusk/45 mix-blend-multiply" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-b from-brand-night/80 via-brand-night/35 via-40% to-brand-night/95"
      />

      <div className="flex flex-col items-start gap-2">
        <BrandLogo variant="blanco" className="w-[200px]" priority />
        <p className="text-caption whitespace-nowrap text-text-on-brand/80">Control de Atenciones e Insumos</p>
      </div>

      <div className="min-h-10 flex-1" />

      <div className="flex w-full max-w-[600px] flex-col items-start gap-4">
        <div className="flex items-center gap-2 rounded-full bg-brand-night/60 px-3 py-1.5">
          <span className="size-2 rounded-full bg-accent-leaf" aria-hidden />
          <p className="text-caption whitespace-nowrap text-text-on-brand">Fundo Villa Alegre · Virú, La Libertad</p>
        </div>
        <h2 className="text-[36px] leading-[44px] font-extrabold tracking-[-0.02em] text-balance text-text-on-brand xl:text-[46px] xl:leading-[56px]">
          Cada labor registrada, cada insumo bajo control.
        </h2>
        <p className="max-w-[520px] text-[16px] leading-[26px] text-text-on-brand/80">
          Registra las atenciones de campo, controla el consumo de insumos y toma decisiones con reportes diarios,
          semanales y mensuales.
        </p>

        <div className="mt-6 flex w-full flex-col gap-[18px] rounded-[16px] border border-text-on-brand/12 bg-brand-night/70 p-6 backdrop-blur-sm">
          <div className="flex w-full items-center">
            <p className="min-w-px flex-1 text-small-medium text-text-on-brand">Resumen de hoy</p>
            <div className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-accent-leaf" aria-hidden />
              <p className="text-caption whitespace-nowrap text-accent-leaf">En vivo</p>
            </div>
          </div>
          <Suspense fallback={<ResumenContenido />}>
            <ResumenEnVivo />
          </Suspense>
        </div>
      </div>

      <p className="mt-10 text-caption whitespace-nowrap text-text-on-brand/60">© 2026 AGRO BLUE PERÚ S.A.C.</p>
    </section>
  );
}

async function ResumenEnVivo() {
  const resumen = await obtenerResumenDelDia();
  return <ResumenContenido resumen={resumen} />;
}

function ResumenContenido({ resumen }: { resumen?: Awaited<ReturnType<typeof obtenerResumenDelDia>> }) {
  const cifras = [
    { valor: resumen ? String(resumen.atenciones) : "—", etiqueta: "Atenciones" },
    { valor: resumen ? String(resumen.insumosUsados) : "—", etiqueta: "Insumos usados" },
    { valor: resumen ? `${resumen.cumplimiento}%` : "—", etiqueta: "Cumplimiento" },
  ];
  const semana = resumen?.semana ?? Array<number>(7).fill(0);
  const maximo = Math.max(...semana, 1);

  return (
    <>
      <div className="flex w-full items-start gap-3 whitespace-nowrap">
        {cifras.map((cifra) => (
          <div key={cifra.etiqueta} className="flex min-w-px flex-1 flex-col gap-0.5">
            <p className="text-kpi text-text-on-brand">{cifra.valor}</p>
            <p className="text-caption text-sidebar-text">{cifra.etiqueta}</p>
          </div>
        ))}
      </div>
      <div className="flex h-[72px] w-full items-end gap-1.5" aria-hidden>
        {semana.map((valor, i) => (
          <div
            key={i}
            className={cn(
              "min-w-px flex-1 rounded-[6px]",
              resumen && i === resumen.indiceHoy ? "bg-accent-leaf" : "bg-text-on-brand/16",
            )}
            style={{ height: 30 + (valor / maximo) * 42 }}
          />
        ))}
      </div>
    </>
  );
}
