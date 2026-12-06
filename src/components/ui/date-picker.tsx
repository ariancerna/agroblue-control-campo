"use client";

import { useCallback, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { hoyIso } from "@/lib/fechas";
import { Select } from "./select";
import { consumirEscape, emitirCambio, PANEL_BASE, usePanelFlotante } from "./use-panel-flotante";

export type DatePickerProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className" | "value" | "defaultValue" | "min" | "max"> & {
  value?: string;
  defaultValue?: string;
  /** Fecha mínima / máxima: "AAAA-MM-DD" o, con hora, "AAAA-MM-DDTHH:MM". */
  min?: string;
  max?: string;
  /** Incluye la hora (valor "AAAA-MM-DDTHH:MM"). */
  withTime?: boolean;
  className?: string;
  /** Clases del botón disparador (reemplazan las de por defecto). */
  triggerClassName?: string;
  /** Contenido del disparador; por defecto, la fecha y el ícono de calendario. */
  renderValue?: (texto: string) => ReactNode;
};

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (a: number, m: number, d: number) => `${a}-${pad(m + 1)}-${pad(d)}`;

/** Suma días a una fecha ISO sin depender de la zona horaria del equipo. */
function sumar(fecha: string, dias: number) {
  const [a, m, d] = fecha.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + dias));
  return iso(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate());
}

/** "2026-12-06T14:35" → "06/12/2026 14:35". */
export function textoFecha(valor: string) {
  if (!valor) return "";
  const [f, h] = valor.split("T");
  const [a, m, d] = f.split("-");
  return `${d}/${m}/${a}${h ? ` ${h.slice(0, 5)}` : ""}`;
}

/** Selector de fecha (y hora) con el estilo del sistema, sin el calendario del navegador. */
export function DatePicker({
  value,
  defaultValue,
  onChange,
  min,
  max,
  withTime = false,
  className,
  triggerClassName,
  renderValue,
  placeholder,
  disabled,
  id: idProp,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...nativo
}: DatePickerProps) {
  const [interno, setInterno] = useState(defaultValue ?? "");
  const controlado = value !== undefined;
  const actual = controlado ? value : interno;
  const [fecha, hora = ""] = actual.split("T");

  const [abierto, setAbierto] = useState(false);
  const [mes, setMes] = useState({ a: 0, m: 0 });
  const [foco, setFoco] = useState("");
  const generado = useId();
  const id = idProp ?? generado;
  const disparadorRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const cerrar = useCallback(() => setAbierto(false), []);
  usePanelFlotante(disparadorRef, panelRef, { abierto, onCerrar: cerrar, altoMaximo: 520, igualarAncho: false });

  const hoy = hoyIso();
  const minFecha = min?.slice(0, 10);
  const maxFecha = max?.slice(0, 10);
  const fueraDeRango = (f: string) => Boolean((minFecha && f < minFecha) || (maxFecha && f > maxFecha));

  const emitir = (nuevo: string) => {
    if (!controlado) setInterno(nuevo);
    if (inputRef.current) emitirCambio(inputRef.current, nuevo);
  };

  const enfocarDia = (f: string) => {
    const [a, m] = f.split("-").map(Number);
    setMes({ a, m: m - 1 });
    setFoco(f);
    requestAnimationFrame(() => gridRef.current?.querySelector<HTMLButtonElement>(`[data-fecha="${f}"]`)?.focus());
  };

  const abrir = () => {
    if (disabled) return;
    setAbierto(true);
    enfocarDia(fecha || (maxFecha && hoy > maxFecha ? maxFecha : hoy));
  };

  const cerrarYVolver = () => {
    setAbierto(false);
    disparadorRef.current?.focus();
  };

  /** Ajusta la hora al rango permitido para la fecha elegida. */
  const acotar = (f: string, h: string) => {
    let v = `${f}T${h || "08:00"}`;
    if (max && max.length > 10 && v > max) v = max;
    if (min && min.length > 10 && v < min) v = min;
    return v;
  };

  const elegirDia = (f: string) => {
    if (fueraDeRango(f)) return;
    if (withTime) {
      emitir(acotar(f, hora));
      setFoco(f);
    } else {
      emitir(f);
      cerrarYVolver();
    }
  };

  const onKeyDownGrid = (e: KeyboardEvent<HTMLDivElement>) => {
    const pasos: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const base = foco || hoy;
    if (e.key in pasos) {
      e.preventDefault();
      enfocarDia(sumar(base, pasos[e.key]));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      const [a, m, d] = base.split("-").map(Number);
      const destino = new Date(Date.UTC(a, m - 1 + (e.key === "PageDown" ? 1 : -1), 1));
      const ultimo = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0)).getUTCDate();
      enfocarDia(iso(destino.getUTCFullYear(), destino.getUTCMonth(), Math.min(d, ultimo)));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const dow = (new Date(`${base}T00:00:00Z`).getUTCDay() + 6) % 7;
      enfocarDia(sumar(base, e.key === "Home" ? -dow : 6 - dow));
    }
  };

  const onKeyDownPanel = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      // Evita que el Escape cierre también el diálogo que contiene el calendario.
      e.preventDefault();
      e.stopPropagation();
      consumirEscape();
      cerrarYVolver();
    }
  };

  // Cuadrícula del mes: semanas de lunes a domingo, con días del mes anterior y siguiente.
  const primero = iso(mes.a, mes.m, 1);
  const desfase = (new Date(Date.UTC(mes.a, mes.m, 1)).getUTCDay() + 6) % 7;
  const diasMes = new Date(Date.UTC(mes.a, mes.m + 1, 0)).getUTCDate();
  const semanas = Math.ceil((desfase + diasMes) / 7);
  const celdas = Array.from({ length: semanas * 7 }, (_, i) => sumar(primero, i - desfase));
  const mesPrevio = sumar(primero, -1);
  const mesSiguiente = sumar(primero, diasMes);
  const cambiarMes = (destino: string) => {
    const [a, m] = destino.split("-").map(Number);
    setMes({ a, m: m - 1 });
  };

  const [hh, mm] = hora ? hora.split(":") : ["", ""];
  const horaPermitida = (h: string, m: string) => {
    const v = `${fecha}T${h}:${m}`;
    return !((max && max.length > 10 && v > max) || (min && min.length > 10 && v < min));
  };
  const cambiarHora = (h: string, m: string) => fecha && emitir(acotar(fecha, `${h}:${m}`));

  const textoActual = textoFecha(actual);
  const vacio = placeholder ?? (withTime ? "dd/mm/aaaa --:--" : "dd/mm/aaaa");

  return (
    <div data-control className={cn("relative flex min-w-0", className)}>
      <input
        {...nativo}
        ref={inputRef}
        type="text"
        autoComplete="off"
        value={actual}
        onChange={onChange ?? (() => {})}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        aria-invalid={ariaInvalid}
        className="sr-only"
      />

      <button
        ref={disparadorRef}
        id={id}
        type="button"
        data-disparador
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-label={ariaLabel ? `${ariaLabel}${textoActual ? `: ${textoActual}` : ""}` : undefined}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !abierto) {
            e.preventDefault();
            abrir();
          }
        }}
        className={cn(
          triggerClassName ??
            "flex min-w-0 flex-1 cursor-pointer items-center gap-2 bg-transparent text-left text-body-regular text-text-primary outline-none disabled:cursor-not-allowed",
        )}
      >
        {renderValue ? (
          renderValue(textoActual || vacio)
        ) : (
          <>
            <span className={cn("min-w-0 flex-1 truncate", !textoActual && "text-text-muted")}>{textoActual || vacio}</span>
            <Calendar size={18} className="shrink-0 text-text-muted" aria-hidden />
          </>
        )}
      </button>

      <div
        ref={panelRef}
        popover="manual"
        role="dialog"
        aria-modal="false"
        aria-label={withTime ? "Elegir fecha y hora" : "Elegir fecha"}
        onKeyDown={onKeyDownPanel}
        className={cn(PANEL_BASE, "w-[296px] rounded-lg p-3")}
      >
        {abierto && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Mes anterior"
                disabled={Boolean(minFecha && mesPrevio < minFecha)}
                onClick={() => cambiarMes(mesPrevio)}
                className="flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-text-secondary outline-none hover:bg-bg-subtle focus-visible:shadow-focus disabled:cursor-not-allowed disabled:text-border-strong disabled:hover:bg-transparent"
              >
                <ChevronLeft size={18} aria-hidden />
              </button>
              <p aria-live="polite" className="flex-1 text-center text-body-semibold text-text-primary first-letter:uppercase">
                {MESES[mes.m]} {mes.a}
              </p>
              <button
                type="button"
                aria-label="Mes siguiente"
                disabled={Boolean(maxFecha && mesSiguiente > maxFecha)}
                onClick={() => cambiarMes(mesSiguiente)}
                className="flex size-8 cursor-pointer items-center justify-center rounded-[8px] text-text-secondary outline-none hover:bg-bg-subtle focus-visible:shadow-focus disabled:cursor-not-allowed disabled:text-border-strong disabled:hover:bg-transparent"
              >
                <ChevronRight size={18} aria-hidden />
              </button>
            </div>

            <div ref={gridRef} role="grid" aria-label={`${MESES[mes.m]} ${mes.a}`} onKeyDown={onKeyDownGrid} className="flex flex-col gap-0.5">
              <div role="row" className="grid grid-cols-7">
                {DIAS.map((d) => (
                  <span key={d} role="columnheader" className="flex h-8 items-center justify-center text-caption text-text-muted">
                    {d}
                  </span>
                ))}
              </div>
              {Array.from({ length: semanas }, (_, s) => (
                <div key={s} role="row" className="grid grid-cols-7 gap-0.5">
                  {celdas.slice(s * 7, s * 7 + 7).map((f) => {
                    const delMes = f.slice(0, 7) === primero.slice(0, 7);
                    const bloqueado = fueraDeRango(f);
                    const elegido = f === fecha;
                    return (
                      <div key={f} role="gridcell" aria-selected={elegido}>
                        <button
                          type="button"
                          data-fecha={f}
                          tabIndex={f === foco ? 0 : -1}
                          disabled={bloqueado}
                          aria-label={`${Number(f.slice(8))} de ${MESES[Number(f.slice(5, 7)) - 1]} de ${f.slice(0, 4)}`}
                          aria-current={f === hoy ? "date" : undefined}
                          onClick={() => elegirDia(f)}
                          onFocus={() => setFoco(f)}
                          className={cn(
                            "flex h-9 w-full cursor-pointer items-center justify-center rounded-[8px] text-small-medium outline-none focus-visible:shadow-focus",
                            elegido
                              ? "bg-brand-primary text-text-on-brand"
                              : bloqueado
                                ? "cursor-not-allowed text-border-strong"
                                : cn(delMes ? "text-text-primary" : "text-text-muted", "hover:bg-bg-subtle"),
                            f === hoy && !elegido && "border border-brand-primary text-brand-primary",
                          )}
                        >
                          {Number(f.slice(8))}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {withTime ? (
              <div className="flex items-center gap-2 border-t border-border-default pt-3">
                <span className="flex-1 text-small-medium text-text-secondary">Hora</span>
                <Select
                  aria-label="Hora"
                  value={hh}
                  disabled={!fecha}
                  onChange={(e) => cambiarHora(e.target.value, mm || "00")}
                  className="w-[76px]"
                  triggerClassName={campoHora}
                >
                  {!hh && <option value="">--</option>}
                  {Array.from({ length: 24 }, (_, h) => pad(h)).map((h) => (
                    <option key={h} value={h} disabled={!horaPermitida(h, "00")}>
                      {h}
                    </option>
                  ))}
                </Select>
                <span className="text-body-semibold text-text-secondary">:</span>
                <Select
                  aria-label="Minutos"
                  value={mm}
                  disabled={!fecha}
                  onChange={(e) => cambiarHora(hh || "08", e.target.value)}
                  className="w-[76px]"
                  triggerClassName={campoHora}
                >
                  {!mm && <option value="">--</option>}
                  {Array.from({ length: 60 }, (_, m) => pad(m)).map((m) => (
                    <option key={m} value={m} disabled={!horaPermitida(hh || "00", m)}>
                      {m}
                    </option>
                  ))}
                </Select>
                <button
                  type="button"
                  onClick={cerrarYVolver}
                  className="ml-1 cursor-pointer rounded-[8px] bg-brand-primary px-3 py-2 text-small-medium text-text-on-brand outline-none hover:bg-brand-primary-hover focus-visible:shadow-focus"
                >
                  Listo
                </button>
              </div>
            ) : (
              !fueraDeRango(hoy) && (
                <div className="flex justify-end border-t border-border-default pt-2">
                  <button
                    type="button"
                    onClick={() => elegirDia(hoy)}
                    className="cursor-pointer rounded-[8px] px-2.5 py-1.5 text-small-medium text-brand-primary outline-none hover:bg-brand-primary-soft focus-visible:shadow-focus"
                  >
                    Hoy
                  </button>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const campoHora =
  "flex w-full cursor-pointer items-center gap-1 rounded-[8px] border border-border-default bg-bg-surface px-2.5 py-1.5 text-left text-body-medium text-text-primary outline-none focus-visible:border-brand-primary focus-visible:shadow-focus disabled:cursor-not-allowed disabled:text-text-muted";
