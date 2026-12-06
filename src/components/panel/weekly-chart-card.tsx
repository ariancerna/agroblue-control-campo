"use client";

import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { TrendChip } from "@/components/ui/trend-chip";
import { cn } from "@/lib/cn";
import type { SerieGrafico } from "@/lib/data/panel";

type Periodo = "dia" | "semana" | "mes";

const BAR_MAX_HEIGHT = 142;

export function WeeklyChartCard({ graficos }: { graficos: Record<Periodo, SerieGrafico> }) {
  const [periodo, setPeriodo] = useState<Periodo>("semana");
  const { titulo, descripcion, total, delta, trend, barras } = graficos[periodo];
  const max = Math.max(1, ...barras.map((d) => d.value));
  const actual = barras.length - 1;

  return (
    <Card className="w-full min-w-0 gap-5 xl:flex-1">
      <CardHeader
        title={titulo}
        description={descripcion}
        className="flex-wrap"
        action={
          <Segmented
            label="Periodo del gráfico"
            value={periodo}
            onChange={setPeriodo}
            options={[
              { value: "dia", label: "Día" },
              { value: "semana", label: "Semana" },
              { value: "mes", label: "Mes" },
            ]}
          />
        }
      />

      <div className="flex items-center gap-2.5">
        <p className="text-kpi text-text-primary">{total}</p>
        <TrendChip trend={trend}>{delta}</TrendChip>
      </div>

      <div className="flex h-[210px] w-full items-end gap-2 sm:gap-4">
        {barras.map((barra, index) => {
          const isCurrent = index === actual;
          return (
            <div key={barra.label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <span className={cn("text-caption", isCurrent ? "text-brand-primary" : "text-text-muted")}>
                {barra.value}
              </span>
              <div
                className={cn(
                  "w-full rounded-t-[8px] rounded-b-[3px]",
                  isCurrent ? "bg-brand-primary" : "bg-brand-primary-soft",
                )}
                style={{ height: Math.max(4, Math.round((barra.value / max) * BAR_MAX_HEIGHT)) }}
              />
              <span
                className={cn("whitespace-nowrap text-caption", isCurrent ? "text-text-primary" : "text-text-muted")}
              >
                {barra.label}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
