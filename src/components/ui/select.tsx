"use client";

import {
  Children,
  isValidElement,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { consumirEscape, emitirCambio, PANEL_BASE, usePanelFlotante } from "./use-panel-flotante";

type Opcion = { value: string; label: string; disabled: boolean; grupo?: string };

export type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "className" | "children" | "multiple"> & {
  /** Opciones como en un select nativo: `<option>` y `<optgroup>`. */
  children?: ReactNode;
  className?: string;
  /** Clases del botón disparador (reemplazan las de por defecto). */
  triggerClassName?: string;
  /** Contenido del disparador; por defecto, la opción elegida y una flecha. */
  renderValue?: (etiqueta: string) => ReactNode;
  /** Texto cuando ninguna opción está elegida. */
  placeholder?: string;
  /** Ancho mínimo de la lista (px). */
  menuMinWidth?: number;
};

const texto = (nodo: ReactNode): string =>
  Children.toArray(nodo)
    .map((n) => (typeof n === "string" || typeof n === "number" ? String(n) : isValidElement<{ children?: ReactNode }>(n) ? texto(n.props.children) : ""))
    .join("");

/** Lee las `<option>` y `<optgroup>` (también dentro de fragmentos y listas). */
function leerOpciones(children: ReactNode, grupo?: string, salida: Opcion[] = []): Opcion[] {
  Children.forEach(children, (hijo) => {
    if (!isValidElement(hijo)) return;
    const el = hijo as ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean; label?: string }>;
    if (el.type === "option") {
      const label = texto(el.props.children);
      salida.push({ value: el.props.value !== undefined ? String(el.props.value) : label, label, disabled: Boolean(el.props.disabled), grupo });
    } else if (el.type === "optgroup") {
      leerOpciones(el.props.children, el.props.label, salida);
    } else {
      leerOpciones(el.props.children, grupo, salida);
    }
  });
  return salida;
}

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Lista desplegable con el estilo del sistema (sin la lista nativa del navegador).
 * Mantiene un `<select>` oculto con el mismo valor para formularios, `required` y `onChange`.
 */
export function Select({
  children,
  className,
  triggerClassName,
  renderValue,
  placeholder = "Seleccionar",
  menuMinWidth,
  value,
  defaultValue,
  onChange,
  disabled,
  id: idProp,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  onBlur,
  onFocus,
  ...nativo
}: SelectProps) {
  const opciones = useMemo(() => leerOpciones(children), [children]);
  const habilitadas = (o: Opcion) => !o.disabled;

  // Mismo criterio que el select nativo: sin valor, queda la primera opción habilitada.
  const inicial = () => {
    if (defaultValue !== undefined) return String(defaultValue);
    return opciones.find(habilitadas)?.value ?? "";
  };
  const [interno, setInterno] = useState(inicial);
  const controlado = value !== undefined;
  const actual = controlado ? String(value) : interno;
  const elegida = opciones.find((o) => o.value === actual);

  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(-1);
  const generado = useId();
  const id = idProp ?? generado;
  const listaId = `${id}-lista`;
  const disparadorRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const busqueda = useRef({ texto: "", hasta: 0 });

  const cerrar = useCallback(() => setAbierto(false), []);
  usePanelFlotante(disparadorRef, panelRef, { abierto, onCerrar: cerrar, anchoMinimo: menuMinWidth, altoMaximo: 288 });

  const enfocar = (i: number) => {
    setActiva(i);
    requestAnimationFrame(() => panelRef.current?.querySelector(`[data-indice="${i}"]`)?.scrollIntoView({ block: "nearest" }));
  };

  const abrir = (indice?: number) => {
    if (disabled) return;
    const seleccion = opciones.findIndex((o) => o.value === actual);
    setAbierto(true);
    enfocar(indice ?? (seleccion >= 0 ? seleccion : opciones.findIndex(habilitadas)));
  };

  const elegir = (i: number) => {
    const o = opciones[i];
    if (!o || o.disabled) return;
    setAbierto(false);
    disparadorRef.current?.focus();
    if (o.value === actual) return;
    if (!controlado) setInterno(o.value);
    if (selectRef.current) emitirCambio(selectRef.current, o.value);
  };

  const mover = (desde: number, paso: 1 | -1) => {
    for (let i = desde + paso; i >= 0 && i < opciones.length; i += paso) if (!opciones[i].disabled) return i;
    return desde;
  };

  const buscar = (tecla: string) => {
    const ahora = Date.now();
    const b = busqueda.current;
    b.texto = ahora > b.hasta ? tecla : b.texto + tecla;
    b.hasta = ahora + 600;
    const q = normalizar(b.texto);
    const desde = abierto ? activa : opciones.findIndex((o) => o.value === actual);
    const orden = [...opciones.keys()].map((k) => (k + desde + (b.texto.length === 1 ? 1 : 0)) % opciones.length);
    return orden.find((i) => !opciones[i].disabled && normalizar(opciones[i].label).startsWith(q)) ?? -1;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key;
    if (!abierto) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(k)) {
        e.preventDefault();
        abrir();
      } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const i = buscar(k);
        if (i >= 0) elegir(i);
      }
      return;
    }
    if (k === "Escape") {
      // Evita que el Escape cierre también el diálogo que contiene la lista.
      e.preventDefault();
      e.stopPropagation();
      consumirEscape();
      cerrar();
    } else if (k === "Tab") {
      cerrar();
    } else if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      enfocar(mover(activa, k === "ArrowDown" ? 1 : -1));
    } else if (k === "Home" || k === "End") {
      e.preventDefault();
      enfocar(k === "Home" ? mover(-1, 1) : mover(opciones.length, -1));
    } else if (k === "PageDown" || k === "PageUp") {
      e.preventDefault();
      let i = activa;
      for (let n = 0; n < 8; n++) i = mover(i, k === "PageDown" ? 1 : -1);
      enfocar(i);
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      elegir(activa);
    } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const i = buscar(k);
      if (i >= 0) enfocar(i);
    }
  };

  const etiqueta = elegida?.label ?? "";

  return (
    <div data-control className={cn("relative flex min-w-0", className)}>
      <select
        {...nativo}
        ref={selectRef}
        value={actual}
        onChange={onChange ?? (() => {})}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
      >
        {children}
      </select>

      <button
        ref={disparadorRef}
        id={id}
        type="button"
        role="combobox"
        data-disparador
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={listaId}
        aria-activedescendant={abierto && activa >= 0 ? `${id}-op-${activa}` : undefined}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={onKeyDown}
        onBlur={onBlur as never}
        onFocus={onFocus as never}
        className={cn(
          triggerClassName ??
            "flex min-w-0 flex-1 cursor-pointer items-center gap-2 bg-transparent text-left text-body-regular text-text-primary outline-none disabled:cursor-not-allowed",
        )}
      >
        {renderValue ? (
          renderValue(etiqueta || placeholder)
        ) : (
          <>
            <span className={cn("min-w-0 flex-1 truncate", !etiqueta && "text-text-muted")}>{etiqueta || placeholder}</span>
            <ChevronDown
              size={18}
              className={cn("shrink-0 text-text-muted transition-transform", abierto && "rotate-180")}
              aria-hidden
            />
          </>
        )}
      </button>

      <ul
        ref={panelRef}
        id={listaId}
        role="listbox"
        popover="manual"
        aria-labelledby={ariaLabel ? undefined : id}
        aria-label={ariaLabel}
        onMouseDown={(e) => e.preventDefault()}
        className={cn(PANEL_BASE, "rounded-md")}
      >
        {opciones.map((o, i) => {
          const titulo = (i === 0 || opciones[i - 1].grupo !== o.grupo) && o.grupo;
          const seleccionada = o.value === actual;
          return (
            <li key={`${o.grupo ?? ""}-${o.value}-${i}`} role="presentation">
              {titulo && (
                <div role="presentation" className="px-3 pt-2.5 pb-1 text-overline text-text-muted uppercase">
                  {titulo}
                </div>
              )}
              <div
                id={`${id}-op-${i}`}
                role="option"
                data-indice={i}
                aria-selected={seleccionada}
                aria-disabled={o.disabled || undefined}
                onPointerMove={() => !o.disabled && activa !== i && setActiva(i)}
                onClick={() => elegir(i)}
                className={cn(
                  "flex min-h-10 items-center gap-2.5 rounded-[8px] px-3 py-2 text-body-regular",
                  o.disabled ? "cursor-not-allowed text-text-muted" : "cursor-pointer",
                  seleccionada ? "font-medium text-brand-primary" : !o.disabled && "text-text-primary",
                  i === activa && !o.disabled && (seleccionada ? "bg-brand-primary-soft" : "bg-bg-subtle"),
                  seleccionada && i !== activa && "bg-brand-primary-soft/60",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {seleccionada && <Check size={16} className="shrink-0" aria-hidden />}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
