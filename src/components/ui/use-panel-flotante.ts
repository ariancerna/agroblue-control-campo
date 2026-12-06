"use client";

import { useEffect, useLayoutEffect, type RefObject } from "react";

const MARGEN = 8;
const SEPARACION = 6;

type Opciones = {
  abierto: boolean;
  onCerrar: () => void;
  /** Ancho mínimo del panel; por defecto, el del disparador. */
  anchoMinimo?: number;
  /** Altura máxima deseada del panel. */
  altoMaximo?: number;
  /** El panel toma el ancho del disparador (listas) o su propio ancho (calendario). */
  igualarAncho?: boolean;
};

/**
 * Muestra un panel (`popover="manual"`) pegado a su disparador: debajo, o encima si no cabe.
 * Al estar en la capa superior, ningún contenedor con overflow ni diálogo modal lo recorta.
 * Se cierra al tocar fuera y se reubica al desplazar o cambiar el tamaño de la ventana.
 */
export function usePanelFlotante(
  disparador: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
  { abierto, onCerrar, anchoMinimo = 0, altoMaximo = 300, igualarAncho = true }: Opciones,
) {
  useLayoutEffect(() => {
    const p = panel.current;
    const d = disparador.current;
    if (!p || !d) return;
    if (!abierto) {
      if (p.matches(":popover-open")) p.hidePopover();
      return;
    }

    const ubicar = () => {
      const r = d.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const ancho = Math.min(Math.max(igualarAncho ? r.width : 0, anchoMinimo), vw - MARGEN * 2);
      // Al menos el ancho del disparador; crece si una opción es más larga, sin salir de la pantalla.
      if (igualarAncho || anchoMinimo) p.style.setProperty("min-width", `${ancho}px`);
      p.style.setProperty("max-width", `${vw - MARGEN * 2}px`);
      const abajo = vh - r.bottom - SEPARACION - MARGEN;
      const arriba = r.top - SEPARACION - MARGEN;
      p.style.setProperty("max-height", "");
      const natural = Math.min(p.scrollHeight, altoMaximo);
      const haciaArriba = abajo < natural && arriba > abajo;
      const alto = Math.min(natural, haciaArriba ? arriba : abajo);
      p.style.setProperty("max-height", `${Math.max(alto, 120)}px`);
      const anchoReal = p.offsetWidth;
      const left = Math.min(Math.max(r.left, MARGEN), vw - anchoReal - MARGEN);
      p.style.setProperty("left", `${Math.max(left, MARGEN)}px`);
      p.style.setProperty("top", `${haciaArriba ? r.top - SEPARACION - p.offsetHeight : r.bottom + SEPARACION}px`);
    };

    if (!p.matches(":popover-open")) p.showPopover();
    ubicar();

    let frame = 0;
    const reubicar = (e?: Event) => {
      if (e && e.target instanceof Node && p.contains(e.target)) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(ubicar);
    };
    const tocarFuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!p.contains(t) && !d.contains(t)) onCerrar();
    };
    const observador = new ResizeObserver(() => reubicar());
    observador.observe(p);
    window.addEventListener("resize", reubicar);
    document.addEventListener("scroll", reubicar, true);
    document.addEventListener("pointerdown", tocarFuera, true);
    return () => {
      cancelAnimationFrame(frame);
      observador.disconnect();
      window.removeEventListener("resize", reubicar);
      document.removeEventListener("scroll", reubicar, true);
      document.removeEventListener("pointerdown", tocarFuera, true);
    };
  }, [abierto, onCerrar, anchoMinimo, altoMaximo, igualarAncho, disparador, panel]);

  // Al desmontar con el panel abierto, lo retira de la capa superior.
  useEffect(() => {
    const p = panel.current;
    return () => {
      if (p?.matches(":popover-open")) p.hidePopover();
    };
  }, [panel]);
}

/** Cambia el valor de un control nativo y emite el evento que React escucha como `onChange`. */
export function emitirCambio(el: HTMLInputElement | HTMLSelectElement, valor: string) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, valor);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

let ultimoEscape = 0;

/** Registra que un panel flotante usó la tecla Escape (para que el diálogo que lo contiene no se cierre). */
export function consumirEscape() {
  ultimoEscape = performance.now();
}

/** Indica si la tecla Escape que está cerrando un diálogo acaba de cerrar un panel flotante. */
export function escapeConsumido() {
  return performance.now() - ultimoEscape < 50;
}

/** Clases que neutralizan los estilos por defecto de `[popover]`. */
export const PANEL_BASE = "fixed inset-auto m-0 overflow-y-auto border border-border-default bg-bg-surface p-1 text-text-primary shadow-elevated";
