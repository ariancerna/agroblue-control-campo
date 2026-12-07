"use client";

import { useEffect, useState, useTransition, type KeyboardEvent as KeyboardEventReact } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Download, Leaf, MapPin, Package, SquarePen, User, Users, X, type LucideIcon } from "lucide-react";
import { validarAtencion } from "@/app/(app)/historial/actions";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { DetalleAtencion } from "@/lib/data/historial";
import { estadoAtencion } from "@/lib/status";

type Pestana = "detalle" | "insumos" | "evidencia" | "trazabilidad";

function Dato({ icon: Icon, label, value, title }: { icon: LucideIcon; label: string; value: string; title?: string }) {
  return (
    <div className="flex w-full items-center gap-2.5 rounded-[10px] bg-bg-subtle p-3 sm:w-[calc(50%-6px)]" title={title}>
      <Icon size={18} className="shrink-0 text-brand-primary" aria-hidden />
      <div className="flex min-w-0 flex-col">
        <p className="text-caption text-text-muted">{label}</p>
        <p className="truncate text-small-medium text-text-primary">{value}</p>
      </div>
    </div>
  );
}

function Titulo({ children }: { children: string }) {
  return <h3 className="text-overline uppercase text-text-muted">{children}</h3>;
}

export function AttentionDrawer({ detalle, cerrarHref }: { detalle: DetalleAtencion; cerrarHref: string }) {
  const router = useRouter();
  const [pestana, setPestana] = useState<Pestana>("detalle");
  const [validando, iniciarValidacion] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const estado = estadoAtencion[detalle.estado];

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push(cerrarHref, { scroll: false });
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [router, cerrarHref]);

  /** Flechas, Inicio y Fin mueven entre pestañas (patrón de pestañas accesibles). */
  function alTeclearPestana(e: KeyboardEventReact<HTMLButtonElement>, indice: number) {
    const total = pestanas.length;
    const destino =
      e.key === "ArrowRight" ? (indice + 1) % total
      : e.key === "ArrowLeft" ? (indice - 1 + total) % total
      : e.key === "Home" ? 0
      : e.key === "End" ? total - 1
      : null;
    if (destino === null) return;
    e.preventDefault();
    setPestana(pestanas[destino].id);
    document.getElementById(`pestana-${pestanas[destino].id}`)?.focus();
  }

  /** Solo se muestra el panel activo; al imprimir salen todos. */
  const panel = (id: Pestana, clases?: string) => ({
    id: `panel-${id}`,
    role: "tabpanel" as const,
    "aria-labelledby": `pestana-${id}`,
    className: cn("w-full flex-col", pestana === id ? "flex" : "hidden print:flex", clases),
  });

  function validar() {
    setError(null);
    iniciarValidacion(async () => {
      const r = await validarAtencion(detalle.id);
      if (!r.ok) return setError(r.error ?? "No se pudo validar.");
      toast.success("Atención validada", `${detalle.codigo} quedó registrada como validada.`);
      router.refresh();
    });
  }

  const pestanas: { id: Pestana; label: string }[] = [
    { id: "detalle", label: "Detalle" },
    { id: "insumos", label: `Insumos (${detalle.insumos.length})` },
    { id: "evidencia", label: `Evidencia (${detalle.evidencias.length})` },
    { id: "trazabilidad", label: "Trazabilidad" },
  ];

  return (
    <div className="fixed inset-0 z-40 print:static print:inset-auto" role="dialog" aria-modal="true" aria-labelledby="detalle-titulo">
      <Link
        href={cerrarHref}
        scroll={false}
        aria-label="Cerrar detalle"
        tabIndex={-1}
        className="absolute inset-0 bg-sidebar-bg/45 print:hidden"
      />
      <aside className="absolute top-0 right-0 flex h-full w-full flex-col overflow-hidden bg-bg-surface shadow-elevated sm:w-[520px] print:static print:h-auto print:w-full print:shadow-none">
        <header className="flex w-full flex-col gap-3 border-b border-border-default px-5 py-6 sm:px-7">
          <div className="flex w-full items-center gap-2">
            <p className="text-overline uppercase text-brand-primary">{detalle.codigo}</p>
            <Badge tone={estado.tone}>{estado.label}</Badge>
            <div className="h-px min-w-px flex-1" />
            <Link
              href={cerrarHref}
              scroll={false}
              aria-label="Cerrar"
              className="flex size-[34px] shrink-0 items-center justify-center rounded-[8px] border border-border-default text-text-secondary outline-none focus-visible:shadow-focus print:hidden"
            >
              <X size={16} aria-hidden />
            </Link>
          </div>
          <h2 id="detalle-titulo" className="text-h2 text-text-primary">
            {detalle.titulo}
          </h2>
          <p className="text-small-regular text-text-muted">{detalle.registro}</p>
          <div role="tablist" className="flex gap-[22px] overflow-x-auto print:hidden" aria-label="Secciones del detalle">
            {pestanas.map((p, i) => (
              <button
                key={p.id}
                id={`pestana-${p.id}`}
                type="button"
                role="tab"
                aria-selected={pestana === p.id}
                aria-controls={`panel-${p.id}`}
                tabIndex={pestana === p.id ? 0 : -1}
                onClick={() => setPestana(p.id)}
                onKeyDown={(e) => alTeclearPestana(e, i)}
                className="flex shrink-0 cursor-pointer flex-col gap-2 rounded-sm outline-none focus-visible:shadow-focus"
              >
                <span className={cn("text-small-medium whitespace-nowrap", pestana === p.id ? "text-brand-primary" : "text-text-muted")}>
                  {p.label}
                </span>
                <span className={cn("h-0.5 w-full", pestana === p.id ? "bg-brand-primary" : "bg-transparent")} />
              </button>
            ))}
          </div>
        </header>

        <div className="flex min-h-px w-full flex-1 flex-col gap-6 overflow-y-auto px-5 py-6 sm:px-7 print:overflow-visible">
          <div {...panel("detalle", "gap-6")}>
            <div className="flex w-full flex-wrap gap-3">
              <Dato icon={Calendar} label="Fecha" value={detalle.fecha} />
              <Dato icon={Clock} label="Horario" value={detalle.horario} />
              <Dato icon={User} label="Responsable" value={detalle.responsable} />
              <Dato icon={MapPin} label="Ubicación" value={detalle.ubicacion} />
              <Dato icon={Leaf} label="Cultivo" value={detalle.cultivo} />
              <Dato
                icon={Users}
                label="Trabajadores"
                value={`${detalle.trabajadores.length} ${detalle.trabajadores.length === 1 ? "operario" : "operarios"}`}
                title={detalle.trabajadores.join(", ")}
              />
            </div>

            <section className="flex w-full flex-col gap-1.5">
              <Titulo>Descripción</Titulo>
              <p className="text-small-regular text-text-secondary">{detalle.descripcion}</p>
            </section>
          </div>

          <section {...panel("insumos", "gap-2")}>
            <Titulo>Insumos utilizados</Titulo>
            {detalle.insumos.length === 0 && (
              <p className="text-small-regular text-text-muted">Esta atención no tiene insumos registrados.</p>
            )}
            {detalle.insumos.map((insumo) => (
              <div key={insumo.nombre} className="flex w-full items-center gap-2.5 rounded-[10px] border border-border-default px-3 py-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-accent-leaf-soft text-accent-leaf">
                  <Package size={14} aria-hidden />
                </span>
                <p className="min-w-px flex-1 text-small-medium text-text-primary">{insumo.nombre}</p>
                <p className="whitespace-nowrap text-small-medium text-text-primary">{insumo.cantidad}</p>
              </div>
            ))}
          </section>

          <section {...panel("evidencia", "gap-2")}>
            <Titulo>Evidencia fotográfica</Titulo>
            {detalle.evidencias.length === 0 ? (
              <p className="text-small-regular text-text-muted">No se adjuntaron fotos.</p>
            ) : (
              <>
                <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {detalle.evidencias.map((foto) => (
                    <a
                      key={foto.id}
                      href={foto.url}
                      target="_blank"
                      rel="noreferrer"
                      className="relative h-[100px] overflow-hidden rounded-[10px] outline-none focus-visible:shadow-focus"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada y temporal de Storage */}
                      <img src={foto.url} alt={foto.nombre} className="size-full object-cover" />
                    </a>
                  ))}
                </div>
                {detalle.evidenciaResumen && <p className="text-caption text-text-muted">{detalle.evidenciaResumen}</p>}
              </>
            )}
          </section>

          <section {...panel("trazabilidad")}>
            <Titulo>Trazabilidad</Titulo>
            <div className="h-2" />
            {detalle.trazabilidad.map((paso, i) => {
              const ultimo = i === detalle.trazabilidad.length - 1;
              return (
                <div key={`${paso.titulo}-${i}`} className="flex gap-3">
                  <div className={cn("flex w-2.5 shrink-0 flex-col items-center", !ultimo && "h-10")}>
                    <span
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        paso.pendiente ? "border-2 border-border-strong bg-bg-surface" : i === 0 ? "bg-brand-primary" : "bg-accent-leaf",
                      )}
                    />
                    {!ultimo && <span className="w-0.5 flex-1 bg-border-default" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className={cn("text-small-medium", paso.pendiente ? "text-text-muted" : "text-text-primary")}>{paso.titulo}</p>
                    <div className="flex items-center gap-3">
                      <p className="text-caption text-text-muted">{paso.detalle}</p>
                      {paso.pendiente && detalle.validable && (
                        <button
                          type="button"
                          onClick={validar}
                          disabled={validando}
                          className="cursor-pointer rounded-sm text-caption text-brand-primary outline-none focus-visible:shadow-focus disabled:cursor-wait print:hidden"
                        >
                          {validando ? "Validando…" : "Validar ahora"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {error && <p className="mt-2 text-caption text-status-danger">{error}</p>}
          </section>
        </div>

        <footer className="flex w-full gap-3 border-t border-border-default px-5 py-[18px] sm:px-7 print:hidden">
          <Button variant="secondary" icon={Download} className="min-w-px flex-1" onClick={() => window.print()}>
            Descargar PDF
          </Button>
          {detalle.editable ? (
            <ButtonLink href={`/atenciones?editar=${detalle.codigo}`} icon={SquarePen} className="min-w-px flex-1">
              Editar atención
            </ButtonLink>
          ) : (
            <span className="group relative flex min-w-px flex-1">
              <Button icon={SquarePen} className="w-full opacity-50" disabled aria-describedby="aviso-no-editable">
                Editar atención
              </Button>
              <span
                id="aviso-no-editable"
                role="tooltip"
                className="pointer-events-none absolute right-0 bottom-full mb-2 rounded-[8px] bg-sidebar-bg px-2.5 py-1.5 text-caption whitespace-nowrap text-text-on-brand opacity-0 shadow-elevated transition-opacity group-hover:opacity-100"
              >
                Las atenciones validadas no se editan
              </span>
            </span>
          )}
        </footer>
      </aside>
    </div>
  );
}
