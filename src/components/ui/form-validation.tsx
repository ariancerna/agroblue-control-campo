"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleAlert } from "lucide-react";

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type Aviso = { mensaje: string; anchor: HTMLElement; contenedor: HTMLElement; top: number; left: number };

/** Mensaje en español según la regla que no se cumple (no depende del idioma del navegador). */
function mensajeDe(el: Control): string {
  const v = el.validity;
  if (v.valueMissing) return el instanceof HTMLSelectElement || el.closest("[data-control]") ? "Selecciona una opción." : "Completa este campo.";
  if (v.typeMismatch) return el.type === "email" ? "Ingresa un correo válido." : "El formato no es válido.";
  if (v.badInput) return "Ingresa un número válido.";
  if (v.rangeUnderflow && "min" in el) return `El valor mínimo es ${el.min}.`;
  if (v.rangeOverflow && "max" in el) return `El valor máximo es ${el.max}.`;
  if (v.tooShort && "minLength" in el) return `Ingresa al menos ${el.minLength} caracteres.`;
  if (v.tooLong && "maxLength" in el) return `Ingresa como máximo ${el.maxLength} caracteres.`;
  if (v.patternMismatch) return el.title || "El formato no es válido.";
  if (v.stepMismatch) return "El valor no es válido.";
  return "Revisa este campo.";
}

/** Elemento visible que representa al control (en listas y calendarios propios, su botón). */
const visibleDe = (el: Control): HTMLElement =>
  el.closest("[data-control]")?.querySelector<HTMLElement>("[data-disparador]") ?? el;

/**
 * Reemplaza las burbujas de validación del navegador por un aviso con el estilo del sistema.
 * La validación sigue siendo la nativa (required, min, max…): solo cambia cómo se muestra.
 */
export function FormValidation() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const primeroRef = useRef(false);

  useEffect(() => {
    // En la página: coordenadas del documento (el aviso acompaña al campo al desplazar).
    // En un diálogo: relativas al diálogo.
    const ubicar = (anchor: HTMLElement, contenedor: HTMLElement) => {
      const r = anchor.getBoundingClientRect();
      if (contenedor === document.body) return { top: r.bottom + window.scrollY + 6, left: Math.max(r.left + window.scrollX, 8) };
      const base = contenedor.getBoundingClientRect();
      return { top: r.bottom - base.top + 6, left: Math.max(r.left - base.left, 8) };
    };

    const alInvalidar = (e: Event) => {
      const el = e.target as Control;
      e.preventDefault(); // sin burbuja del navegador
      el.setAttribute("data-invalido", "");
      el.closest("[data-control]")?.setAttribute("data-invalido", "");
      // Como el navegador: solo se avisa del primer campo inválido de cada envío.
      if (primeroRef.current) return;
      primeroRef.current = true;
      setTimeout(() => (primeroRef.current = false), 0);
      const anchor = visibleDe(el);
      anchor.scrollIntoView({ block: "center" });
      anchor.focus({ preventScroll: true });
      const contenedor = anchor.closest("dialog") ?? document.body;
      setAviso({ mensaje: mensajeDe(el), anchor, contenedor, ...ubicar(anchor, contenedor) });
    };

    const alCorregir = (e: Event) => {
      const el = e.target as HTMLElement;
      if (!(el instanceof HTMLElement) || !el.hasAttribute("data-invalido")) return;
      el.removeAttribute("data-invalido");
      el.closest("[data-control]")?.removeAttribute("data-invalido");
      setAviso((a) => (a && (a.anchor === el || a.anchor === visibleDe(el as Control)) ? null : a));
    };

    document.addEventListener("invalid", alInvalidar, true);
    document.addEventListener("input", alCorregir, true);
    document.addEventListener("change", alCorregir, true);
    return () => {
      document.removeEventListener("invalid", alInvalidar, true);
      document.removeEventListener("input", alCorregir, true);
      document.removeEventListener("change", alCorregir, true);
    };
  }, []);

  // El aviso se va solo, al tocar en otro lado o (en un diálogo) al desplazar su contenido.
  useEffect(() => {
    if (!aviso) return;
    const quitar = () => setAviso(null);
    const t = setTimeout(quitar, 5000);
    const enDialogo = aviso.contenedor !== document.body;
    const t2 = setTimeout(() => enDialogo && aviso.contenedor.addEventListener("scroll", quitar, { capture: true, passive: true }), 150);
    document.addEventListener("pointerdown", quitar, { capture: true, once: true });
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
      aviso.contenedor.removeEventListener("scroll", quitar, { capture: true });
      document.removeEventListener("pointerdown", quitar, { capture: true });
    };
  }, [aviso]);

  if (!aviso) return null;
  return createPortal(
    <div
      role="alert"
      style={{ top: aviso.top, left: aviso.left }}
      className="pointer-events-none absolute z-50 flex max-w-[280px] items-center gap-2 rounded-md border border-status-danger/30 bg-bg-surface px-3 py-2 text-small-medium text-text-primary shadow-elevated"
    >
      <span className="absolute -top-[5px] left-4 size-2.5 rotate-45 border-t border-l border-status-danger/30 bg-bg-surface" aria-hidden />
      <CircleAlert size={16} className="shrink-0 text-status-danger" aria-hidden />
      {aviso.mensaje}
    </div>,
    aviso.contenedor,
  );
}
