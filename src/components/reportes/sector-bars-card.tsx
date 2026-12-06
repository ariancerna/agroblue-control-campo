import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { SectorReporte } from "@/lib/data/reportes";

/** Altura de la barra más alta, en píxeles. */
const ALTO_MAXIMO = 130;

export function SectorBarsCard({ periodo, sectores, destacado }: { periodo: string; sectores: SectorReporte[]; destacado?: string }) {
  const maximo = Math.max(1, ...sectores.map((s) => s.cantidad));
  const lider = destacado || sectores.reduce<SectorReporte | null>((a, s) => (!a || s.cantidad > a.cantidad ? s : a), null)?.sector;

  return (
    <Card className="w-full shrink-0 gap-4 xl:w-[380px]">
      <CardHeader title="Atenciones por sector" description={periodo} />
      <ul className="flex h-[190px] w-full items-end gap-[18px]">
        {sectores.map((s) => (
          <li key={s.sector} className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <span className="text-small-medium text-text-primary">{s.cantidad.toLocaleString("en-US")}</span>
            <span
              className={cn("w-full rounded-t-[8px]", s.sector === lider && s.cantidad > 0 ? "bg-accent-leaf" : "bg-accent-leaf-soft")}
              style={{ height: Math.max(4, Math.round((s.cantidad / maximo) * ALTO_MAXIMO)) }}
              aria-hidden
            />
            <span className="max-w-full truncate text-caption text-text-muted">{s.sector}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
