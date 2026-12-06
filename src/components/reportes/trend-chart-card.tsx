"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import type { PuntoSerie } from "@/lib/data/reportes";

type TrendChartCardProps = {
  titulo: string;
  descripcion: string;
  leyendas: { actual: string; anterior: string };
  puntos: PuntoSerie[];
};

const ANCHO = 640;
const ALTO = 200;
const MAX_ETIQUETAS = 6;

/** Índices repartidos de forma pareja para las etiquetas del eje X. */
function indicesEtiquetas(n: number): number[] {
  if (n <= 7) return Array.from({ length: n }, (_, i) => i);
  return [...new Set(Array.from({ length: MAX_ETIQUETAS }, (_, k) => Math.round((k * (n - 1)) / (MAX_ETIQUETAS - 1))))];
}

function trazo(valores: (number | null)[], x: (i: number) => number, y: (v: number) => number): string {
  return valores
    .map((v, i) => (v === null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`))
    .filter(Boolean)
    .map((p, i) => `${i === 0 ? "M" : "L"}${p}`)
    .join(" ");
}

export function TrendChartCard({ titulo, descripcion, leyendas, puntos }: TrendChartCardProps) {
  const gradienteId = useId();
  const n = puntos.length;
  const ultimo = Math.max(0, n - 1);
  const [activo, setActivo] = useState<number | null>(null);
  const indice = activo ?? ultimo;

  const maximo = Math.max(4, ...puntos.flatMap((p) => [p.actual, p.anterior ?? 0]));
  const tope = maximo * 1.12;
  const x = (i: number) => (n <= 1 ? ANCHO / 2 : (i / (n - 1)) * ANCHO);
  const y = (v: number) => ALTO - (v / tope) * ALTO;

  const lineaActual = trazo(puntos.map((p) => p.actual), x, y);
  const lineaAnterior = trazo(puntos.map((p) => p.anterior), x, y);
  const area = n > 1 ? `${lineaActual} L${ANCHO},${ALTO} L0,${ALTO} Z` : "";

  const punto = puntos[indice];
  const izquierda = (x(indice) / ANCHO) * 100;
  const etiquetas = indicesEtiquetas(n);

  const moverPuntero = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = n <= 1 ? 0 : Math.round(((e.clientX - r.left) / r.width) * (n - 1));
    setActivo(Math.min(ultimo, Math.max(0, i)));
  };

  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") setActivo(Math.max(0, indice - 1));
    else if (e.key === "ArrowRight") setActivo(Math.min(ultimo, indice + 1));
    else return;
    e.preventDefault();
  };

  const total = puntos.reduce((s, p) => s + p.actual, 0);

  return (
    <Card className="w-full min-w-0 gap-4 xl:flex-1">
      <CardHeader
        title={titulo}
        description={descripcion}
        className="flex-wrap"
        action={
          <div className="flex shrink-0 basis-full flex-wrap items-start gap-4 sm:basis-auto">
            <span className="flex items-center gap-1.5">
              <span className="h-[3px] w-3.5 rounded-[2px] bg-brand-primary" aria-hidden />
              <span className="whitespace-nowrap text-caption text-text-secondary">{leyendas.actual}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-[3px] w-3.5 rounded-[2px] bg-border-strong" aria-hidden />
              <span className="whitespace-nowrap text-caption text-text-secondary">{leyendas.anterior}</span>
            </span>
          </div>
        }
      />

      <div className="relative flex w-full flex-col gap-2">
        <div
          role="img"
          tabIndex={0}
          aria-label={`${titulo}: ${total} atenciones en ${leyendas.actual}. Usa las flechas para recorrer los valores.`}
          className="relative h-[200px] w-full touch-pan-y rounded-[4px] outline-none focus-visible:shadow-focus"
          onPointerMove={moverPuntero}
          onPointerDown={moverPuntero}
          onPointerLeave={() => setActivo(null)}
          onKeyDown={teclado}
        >
          <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id={gradienteId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--color-brand-primary)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="var(--color-brand-primary)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 1 / 3, 2 / 3].map((f) => (
              <line
                key={f}
                x1="0"
                x2={ANCHO}
                y1={f * ALTO + 0.5}
                y2={f * ALTO + 0.5}
                className="stroke-border-default"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {area && <path d={area} fill={`url(#${gradienteId})`} />}
            {lineaAnterior && (
              <path
                d={lineaAnterior}
                fill="none"
                className="stroke-border-strong"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {lineaActual && (
              <path
                d={lineaActual}
                fill="none"
                className="stroke-brand-primary"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          {punto && (
            <>
              <span
                className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-primary bg-bg-surface"
                style={{ left: `${izquierda}%`, top: y(punto.actual) }}
                aria-hidden
              />
              <div
                className="pointer-events-none absolute top-[-2px] flex flex-col gap-0.5 whitespace-nowrap rounded-[8px] bg-sidebar-bg px-2.5 py-2"
                style={izquierda > 50 ? { right: `calc(${100 - izquierda}% + 14px)` } : { left: `calc(${izquierda}% + 14px)` }}
                aria-live="polite"
              >
                <span className="text-caption text-sidebar-text">{punto.tooltip}</span>
                <span className="text-small-medium text-text-on-brand">
                  {punto.actual} {punto.actual === 1 ? "atención" : "atenciones"}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex w-full items-start justify-between text-caption text-text-muted" aria-hidden>
          {etiquetas.map((i) => (
            <span key={i} className="whitespace-nowrap">
              {puntos[i].label}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}
