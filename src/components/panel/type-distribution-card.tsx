import Link from "next/link";
import { Ellipsis } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import type { TipoDistribucion } from "@/lib/data/panel";

const colorClasses: Record<TipoDistribucion["color"], string> = {
  brand: "bg-brand-primary",
  info: "bg-status-info",
  leaf: "bg-accent-leaf",
  warning: "bg-status-warning",
  muted: "bg-text-muted",
};

/** La barra del tipo más frecuente ocupa el 95 % del ancho disponible. */
const MAX_BAR_RATIO = 0.95;

export function TypeDistributionCard({ items, mes, verReportes }: { items: TipoDistribucion[]; mes: string; verReportes: boolean }) {
  const max = Math.max(1, ...items.map((item) => item.cantidad));

  return (
    <Card className="w-full shrink-0 gap-[18px] xl:w-[380px]">
      <CardHeader
        title="Atenciones por tipo"
        description={`Distribución del mes de ${mes}`}
        action={
          verReportes && (
            <Link
              href="/reportes"
              aria-label="Ver en reportes"
              className="shrink-0 rounded-md text-text-muted outline-none focus-visible:shadow-focus"
            >
              <Ellipsis size={18} aria-hidden />
            </Link>
          )
        }
      />

      {items.length === 0 && (
        <p className="text-small-regular text-text-muted">Aún no hay atenciones este mes.</p>
      )}

      {items.map((item) => (
        <div key={item.tipo} className="flex w-full flex-col gap-2">
          <div className="flex w-full items-center gap-2">
            <span className={`size-2 shrink-0 rounded-full ${colorClasses[item.color]}`} aria-hidden />
            <span className="min-w-0 flex-1 text-small-medium text-text-primary">{item.tipo}</span>
            <span className="whitespace-nowrap text-caption text-text-muted">
              {item.cantidad} · {item.porcentaje}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-bg-canvas">
            <div
              className={`h-full rounded-[3px] ${colorClasses[item.color]}`}
              style={{ width: `${(item.cantidad / max) * MAX_BAR_RATIO * 100}%` }}
            />
          </div>
        </div>
      ))}
    </Card>
  );
}
