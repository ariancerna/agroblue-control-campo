"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { InsumoReporte } from "@/lib/data/reportes";

const TOP = 5;
const ANCHO_BARRA = 110;

const columnas = [
  { titulo: "Insumo", clase: "min-w-0 flex-1" },
  { titulo: "Categoría", clase: "w-[110px]" },
  { titulo: "Cantidad", clase: "w-[80px]" },
  { titulo: "Participación", clase: "w-[150px]" },
  { titulo: "Var.", clase: "w-[56px]" },
];

export function ConsumptionCard({ insumos }: { insumos: InsumoReporte[] }) {
  const [todos, setTodos] = useState(false);
  const filas = todos ? insumos : insumos.slice(0, TOP);
  const maximo = Math.max(1, ...insumos.map((i) => i.participacion));

  return (
    <Card className="w-full min-w-0 gap-3 xl:flex-1">
      <CardHeader
        title="Consumo de insumos del periodo"
        description={todos ? `${insumos.length} insumos por cantidad consumida` : `Top ${TOP} insumos por cantidad consumida`}
        action={
          insumos.length > TOP && (
            <Button variant="ghost" size="sm" onClick={() => setTodos((v) => !v)} aria-expanded={todos}>
              {todos ? `Ver top ${TOP}` : "Ver todos"}
            </Button>
          )
        }
      />

      <div className="w-full overflow-x-auto">
        <div role="table" className="flex min-w-[600px] flex-col">
          <div role="row" className="flex w-full items-start gap-4 rounded-[8px] bg-bg-subtle px-4 py-2.5">
            {columnas.map((c) => (
              <div key={c.titulo} role="columnheader" className={cn("flex shrink-0 text-overline uppercase whitespace-nowrap text-text-muted", c.clase)}>
                {c.titulo}
              </div>
            ))}
          </div>

          {filas.length === 0 && (
            <div role="row" className="flex px-4 py-6">
              <p role="cell" className="text-small-regular text-text-muted">
                Sin consumos registrados en el periodo.
              </p>
            </div>
          )}

          {filas.map((i) => (
            <div key={i.id} role="row" className="flex w-full items-center gap-4 border-b border-border-default px-4 py-3">
              <div role="cell" className="flex min-w-0 flex-1 items-center">
                <span className="truncate text-small-medium text-text-primary">{i.nombre}</span>
              </div>
              <div role="cell" className="flex w-[110px] shrink-0 items-center">
                <span className="truncate text-small-regular text-text-secondary">{i.categoria}</span>
              </div>
              <div role="cell" className="flex w-[80px] shrink-0 items-center">
                <span className="whitespace-nowrap text-small-medium text-text-primary">{i.cantidad}</span>
              </div>
              <div role="cell" className="flex w-[150px] shrink-0 items-center gap-2">
                <span className="relative h-1.5 w-[110px] shrink-0 overflow-hidden rounded-[3px] bg-bg-canvas" aria-hidden>
                  <span
                    className="absolute inset-y-0 left-0 rounded-[3px] bg-brand-primary"
                    style={{ width: Math.max(2, Math.round((i.participacion / maximo) * ANCHO_BARRA)) }}
                  />
                </span>
                <span className="whitespace-nowrap text-caption text-text-secondary">{i.participacion}%</span>
              </div>
              <div role="cell" className="flex w-[56px] shrink-0 items-center">
                <span className={cn("whitespace-nowrap text-small-medium", i.sube ? "text-accent-leaf-strong" : "text-status-danger")}>
                  {i.variacion}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
