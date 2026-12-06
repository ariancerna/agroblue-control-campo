import { Suspense } from "react";
import { Leaf } from "lucide-react";
import { cn } from "@/lib/cn";
import { obtenerResumenDelDia } from "@/lib/data/resumen";

// Franjas diagonales del fondo: posición y opacidad de cada una.
const franjas = [
  { left: -60, top: 137.48, tono: "bg-accent-leaf/5" },
  { left: 10, top: 157.48, tono: "bg-accent-leaf/6" },
  { left: 80, top: 177.48, tono: "bg-accent-leaf/7" },
  { left: 150, top: 197.48, tono: "bg-accent-leaf/9" },
  { left: 220, top: 217.48, tono: "bg-accent-leaf/10" },
  { left: 290, top: 237.48, tono: "bg-accent-leaf/11" },
  { left: 360, top: 257.48, tono: "bg-accent-leaf/12" },
  { left: 430, top: 277.48, tono: "bg-accent-leaf/13" },
  { left: 500, top: 297.48, tono: "bg-accent-leaf/15" },
];

export function BrandPanel() {
  return (
    <section className="relative hidden w-[680px] shrink-0 flex-col items-start overflow-hidden bg-linear-127 from-brand-night from-14% via-brand-dusk via-57% to-brand-lagoon to-86% px-14 py-12 lg:flex">
      {franjas.map((franja) => (
        <div
          key={franja.left}
          aria-hidden
          className="pointer-events-none absolute flex h-[445.48px] w-[806.86px] items-center justify-center"
          style={{ left: franja.left, top: franja.top }}
        >
          <div className={cn("h-[26px] w-[900px] -rotate-28 rounded-[13px]", franja.tono)} />
        </div>
      ))}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[-120px] left-[380px] size-[420px] rounded-full bg-brand-primary/35 blur-[60px]"
      />

      <div className="relative flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-[12px] bg-linear-135 from-brand-primary to-accent-leaf to-50%">
          <Leaf size={24} className="text-text-on-brand" aria-hidden />
        </div>
        <div className="flex flex-col whitespace-nowrap">
          <p className="text-h2 text-text-on-brand">Agro Blue</p>
          <p className="text-caption text-sidebar-text">Control de Atenciones e Insumos</p>
        </div>
      </div>

      <div className="min-h-px flex-1" />

      <div className="relative flex flex-col items-start gap-4">
        <div className="flex items-center gap-2 rounded-full border border-text-on-brand/12 bg-text-on-brand/8 px-3 py-1.5">
          <span className="size-2 rounded-full bg-accent-leaf" aria-hidden />
          <p className="text-caption whitespace-nowrap text-text-on-brand">Fundo Villa Alegre · Virú, La Libertad</p>
        </div>
        <h2 className="text-[44px] leading-[54px] font-extrabold tracking-[-0.02em] whitespace-nowrap text-text-on-brand">
          Cada labor registrada,
          <br />
          cada insumo bajo control.
        </h2>
        <p className="w-[500px] text-[16px] leading-[26px] text-sidebar-text">
          Registra las atenciones de campo, controla el consumo de insumos y toma decisiones con reportes diarios,
          semanales y mensuales.
        </p>
      </div>

      <div className="h-10 shrink-0" />

      <div className="relative flex w-full flex-col gap-[18px] rounded-[20px] border border-text-on-brand/12 bg-text-on-brand/6 p-6 backdrop-blur-[12px]">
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

      <div className="min-h-px flex-1" />

      <p className="relative text-caption whitespace-nowrap text-sidebar-text">
        © 2026 AGRO BLUE PERÚ S.A.C. · RUC 20614746379
      </p>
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
