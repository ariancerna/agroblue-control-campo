import { Card, CardHeader } from "@/components/ui/card";
import type { ColorTipoReporte, TipoReporte } from "@/lib/data/reportes";

const fondo: Record<ColorTipoReporte, string> = {
  brand: "bg-brand-primary",
  info: "bg-status-info",
  leaf: "bg-accent-leaf",
  warning: "bg-status-warning",
  neutral: "bg-border-strong",
};

const trazo: Record<ColorTipoReporte, string> = {
  brand: "stroke-brand-primary",
  info: "stroke-status-info",
  leaf: "stroke-accent-leaf",
  warning: "stroke-status-warning",
  neutral: "stroke-border-strong",
};

const TAMANO = 150;
const GROSOR = 26;
const RADIO = (TAMANO - GROSOR) / 2;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;
/** Separación blanca entre segmentos, en píxeles del arco. */
const SEPARACION = 2.5;

export function TypeDonutCard({ total, descripcion, items }: { total: number; descripcion: string; items: TipoReporte[] }) {
  const largos = items.map((item) => (total ? (item.cantidad / total) * CIRCUNFERENCIA : 0));
  const segmentos = items.map((item, i) => ({
    ...item,
    largo: largos[i],
    inicio: largos.slice(0, i).reduce((s, l) => s + l, 0),
  }));
  const separar = segmentos.length > 1;

  return (
    <Card className="w-full shrink-0 gap-[18px] xl:w-[380px]">
      <CardHeader title="Por tipo de atención" description={descripcion} />

      <div className="flex w-full flex-col items-center gap-5 sm:flex-row">
        <div className="relative size-[150px] shrink-0">
          <svg viewBox={`0 0 ${TAMANO} ${TAMANO}`} className="size-full -rotate-90" aria-hidden>
            <circle cx={TAMANO / 2} cy={TAMANO / 2} r={RADIO} fill="none" strokeWidth={GROSOR} className="stroke-bg-canvas" />
            {segmentos.map((s) => (
              <circle
                key={s.tipo}
                cx={TAMANO / 2}
                cy={TAMANO / 2}
                r={RADIO}
                fill="none"
                strokeWidth={GROSOR}
                className={trazo[s.color]}
                strokeDasharray={`${Math.max(0, s.largo - (separar ? SEPARACION : 0))} ${CIRCUNFERENCIA}`}
                strokeDashoffset={-s.inicio}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-h1 text-text-primary">{total.toLocaleString("en-US")}</span>
            <span className="text-caption text-text-muted">{total === 1 ? "atención" : "atenciones"}</span>
          </div>
        </div>

        <ul className="flex w-full min-w-0 flex-1 flex-col gap-2.5">
          {items.length === 0 && <li className="text-small-regular text-text-muted">Sin atenciones en el periodo.</li>}
          {items.map((item) => (
            <li key={item.tipo} className="flex w-full items-center gap-2">
              <span className={`size-2.5 shrink-0 rounded-[3px] ${fondo[item.color]}`} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-small-regular text-text-secondary" title={item.tipo}>
                {item.tipo}
              </span>
              <span className="whitespace-nowrap text-small-medium text-text-primary">{item.porcentaje}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
