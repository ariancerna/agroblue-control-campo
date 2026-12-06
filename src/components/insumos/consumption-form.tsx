"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ClipboardList, History, Package, Plus, SquarePen, TriangleAlert, X } from "lucide-react";
import { guardarConsumo } from "@/app/(app)/insumos/actions";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/ui/page-header";
import { SummaryList } from "@/components/ui/summary-list";
import { cn } from "@/lib/cn";
import type { AtencionOpcion, InsumoOpcion } from "@/lib/data/insumos";
import { UNIDAD_CORTA } from "@/lib/unidades";

const NOMBRE_UNIDAD = { KG: "Kilogramos", L: "Litros", UND: "Unidades", PARES: "Pares" } as const;

type Linea = { key: number; insumoId: string; cantidad: string };

const inputClasses =
  "h-9 rounded-[8px] border border-border-default bg-bg-surface px-2.5 text-small-regular text-text-primary outline-none focus:border-brand-primary focus:shadow-focus";

const numero = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

function StockStatus({ insumo }: { insumo: InsumoOpcion }) {
  const bajo = insumo.stockActual < insumo.stockMinimo;
  return (
    <div className="flex items-center gap-2">
      <span className="whitespace-nowrap text-small-medium text-text-primary">
        {numero(insumo.stockActual)} {UNIDAD_CORTA[insumo.unidad]}
      </span>
      <Badge tone={bajo ? "warning" : "success"}>{bajo ? "Stock bajo" : "Disponible"}</Badge>
    </div>
  );
}

function InsumoDetail({ insumo, cantidad }: { insumo: InsumoOpcion; cantidad: number }) {
  const abrev = UNIDAD_CORTA[insumo.unidad];
  const restante = Math.max(insumo.stockActual - cantidad, 0);
  const referencia = Math.max(insumo.capacidad ?? 0, insumo.ultimoIngreso?.cantidad ?? 0, insumo.stockActual, 1);
  const bajo = restante < insumo.stockMinimo;
  const excede = cantidad > insumo.stockActual;

  return (
    <Card className="w-full gap-4">
      <CardHeader
        title={insumo.nombre}
        description="Insumo seleccionado"
        action={insumo.stockActual < insumo.stockMinimo && <Badge tone="warning">Stock bajo</Badge>}
      />
      <SummaryList
        items={[
          { label: "Categoría", value: insumo.categoria },
          { label: "Unidad base", value: `${NOMBRE_UNIDAD[insumo.unidad]} (${abrev})` },
          { label: "Ubicación", value: insumo.ubicacion },
          {
            label: "Último ingreso",
            value: insumo.ultimoIngreso ? `${insumo.ultimoIngreso.fecha} · ${numero(insumo.ultimoIngreso.cantidad)} ${abrev}` : "—",
          },
        ]}
      />

      <div className="flex w-full flex-col gap-2">
        <div className="flex w-full text-small-medium">
          <span className="min-w-0 flex-1 text-text-primary">Stock tras este consumo</span>
          <span className={cn("whitespace-nowrap", bajo ? "text-status-warning" : "text-accent-leaf-strong")}>
            {numero(restante)} / {numero(referencia)} {abrev}
          </span>
        </div>
        <div className="relative h-2 w-full rounded-[4px] bg-bg-canvas">
          <div
            className={cn("absolute top-0 left-0 h-2 rounded-[4px]", bajo ? "bg-status-warning" : "bg-accent-leaf")}
            style={{ width: `${Math.max((restante / referencia) * 100, 3)}%` }}
          />
          <div
            className="absolute -top-[3px] h-3.5 w-0.5 bg-text-secondary"
            style={{ left: `${Math.min((insumo.stockMinimo / referencia) * 100, 100)}%` }}
            aria-hidden
          />
        </div>
        <p className="text-caption text-text-muted">
          Mínimo recomendado: {numero(insumo.stockMinimo)} {abrev}
        </p>
      </div>

      {(bajo || excede) && (
        <div className="flex w-full items-start gap-2.5 rounded-md bg-status-warning-soft p-3 text-status-warning">
          <TriangleAlert size={18} className="shrink-0" aria-hidden />
          <p className="min-w-0 flex-1 text-caption">
            {excede
              ? `La cantidad supera el stock disponible (${numero(insumo.stockActual)} ${abrev}).`
              : "Al registrar, se notificará automáticamente a Logística y Almacén para su reposición."}
          </p>
        </div>
      )}
    </Card>
  );
}

type ConsumptionFormProps = {
  insumos: InsumoOpcion[];
  atencionInicial: AtencionOpcion | null;
  atenciones: AtencionOpcion[];
  almaceneros: { id: string; nombre: string; cargo: string }[];
  hoy: string;
  aviso?: string;
};

export function ConsumptionForm({ insumos, atencionInicial, atenciones, almaceneros, hoy, aviso }: ConsumptionFormProps) {
  const router = useRouter();
  const [enviando, iniciarEnvio] = useTransition();
  const [clienteId] = useState(() => crypto.randomUUID());
  const [atencion, setAtencion] = useState<AtencionOpcion | null>(atencionInicial);
  const [eligiendoAtencion, setEligiendoAtencion] = useState(!atencionInicial);
  const [lineas, setLineas] = useState<Linea[]>([{ key: 1, insumoId: "", cantidad: "" }]);
  const [seleccionada, setSeleccionada] = useState(1);
  const [fecha, setFecha] = useState(hoy);
  const [entregadoPorId, setEntregadoPorId] = useState(almaceneros[0]?.id ?? "");
  const [observaciones, setObservaciones] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [campos, setCampos] = useState<Partial<Record<string, string>>>({});

  const porId = new Map(insumos.map((i) => [i.id, i]));
  const lineaActiva = lineas.find((l) => l.key === seleccionada) ?? lineas[0];
  const insumoActivo = lineaActiva ? porId.get(lineaActiva.insumoId) : undefined;
  const lineasConInsumo = lineas.filter((l) => porId.has(l.insumoId));

  const totales = lineasConInsumo.reduce(
    (acc, linea) => {
      const cantidad = Number(linea.cantidad) || 0;
      const unidad = porId.get(linea.insumoId)!.unidad;
      if (unidad === "KG") acc.solidos += cantidad;
      if (unidad === "L") acc.liquidos += cantidad;
      return acc;
    },
    { solidos: 0, liquidos: 0 },
  );

  function updateLinea(key: number, cambios: Partial<Linea>) {
    setLineas((actuales) => actuales.map((l) => (l.key === key ? { ...l, ...cambios } : l)));
  }

  function removeLinea(key: number) {
    setLineas((actuales) => {
      const resto = actuales.filter((l) => l.key !== key);
      return resto.length ? resto : [{ key: key + 1, insumoId: "", cantidad: "" }];
    });
  }

  function addLinea() {
    const key = Math.max(0, ...lineas.map((l) => l.key)) + 1;
    setLineas((actuales) => [...actuales, { key, insumoId: "", cantidad: "" }]);
    setSeleccionada(key);
  }

  function elegirAtencion(codigo: string) {
    const elegida = atenciones.find((a) => a.codigo === codigo) ?? null;
    setAtencion(elegida);
    if (elegida) {
      setEligiendoAtencion(false);
      window.history.replaceState(null, "", `/insumos?atencion=${elegida.codigo}`);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    iniciarEnvio(async () => {
      const resultado = await guardarConsumo(
        { atencion: atencion?.codigo ?? "", fecha, entregadoPorId, observaciones, clienteId },
        lineasConInsumo.map((l) => ({ insumoId: l.insumoId, cantidad: Number(l.cantidad) })),
      );
      if (!resultado.ok) {
        setError(resultado.error);
        setCampos(resultado.campos ?? {});
        return;
      }
      toast.success(`Consumo ${resultado.codigo} registrado`, `Vinculado a ${resultado.atencion}. El stock se actualizó.`);
      router.push(`/historial?atencion=${resultado.atencion}&consumo=${encodeURIComponent(resultado.codigo)}`);
    });
  }

  const usados = new Set(lineas.map((l) => l.insumoId));

  return (
    <>
      <PageHeader
        overline="Insumos · Consumo en campo"
        title="Registrar insumos utilizados"
        description="Vincula cada consumo con su atención para mantener la trazabilidad del uso de recursos."
        actions={
          <>
            <ButtonLink href="/panel" variant="secondary">
              Cancelar
            </ButtonLink>
            <Button icon={Check} form="form-consumo" type="submit" disabled={enviando}>
              {enviando ? "Registrando…" : "Registrar consumo"}
            </Button>
          </>
        }
      />

      {(error || aviso) && (
        <p
          role={error ? "alert" : "status"}
          className={error ? "text-small-medium text-status-danger" : "text-small-medium text-accent-leaf-strong"}
        >
          {error ?? aviso}
        </p>
      )}

      <div className="flex w-full flex-col items-start gap-5 xl:flex-row">
        <form id="form-consumo" onSubmit={handleSubmit} className="flex w-full min-w-0 flex-col gap-5 xl:flex-1">
          <div className="flex w-full flex-col gap-3 rounded-lg border border-brand-primary bg-brand-primary-soft px-5 py-4">
            <div className="flex w-full items-center gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-brand-primary text-text-on-brand">
                <ClipboardList size={20} aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-overline uppercase text-brand-primary">Atención vinculada</p>
                {atencion ? (
                  <>
                    <p className="text-body-semibold text-text-primary">
                      {atencion.codigo} · {atencion.tipo} — {atencion.ubicacion}
                    </p>
                    <p className="text-caption text-text-secondary">
                      {atencion.fecha} · {atencion.hora} · Responsable: {atencion.responsable}
                    </p>
                  </>
                ) : (
                  <p className="text-body-semibold text-text-primary">Selecciona la atención</p>
                )}
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={SquarePen}
                aria-expanded={eligiendoAtencion}
                onClick={() => setEligiendoAtencion((v) => !v)}
              >
                Cambiar
              </Button>
            </div>
            {eligiendoAtencion && (
              <Field
                type="select"
                aria-label="Atención vinculada"
                value={atencion?.codigo ?? ""}
                onChange={(e) => elegirAtencion(e.target.value)}
                error={Boolean(campos.atencion)}
                helper={campos.atencion}
              >
                <option value="" disabled>
                  Elige una atención de los últimos 30 días…
                </option>
                {atenciones.map((a) => (
                  <option key={a.codigo} value={a.codigo}>
                    {a.codigo} · {a.tipo} — {a.ubicacion} · {a.fecha}
                  </option>
                ))}
              </Field>
            )}
          </div>

          <Card className="w-full gap-4">
            <CardHeader
              title="Insumos utilizados"
              description="Agrega uno o más insumos consumidos en la labor"
              action={
                <Badge tone="neutral">
                  {lineasConInsumo.length} {lineasConInsumo.length === 1 ? "insumo" : "insumos"}
                </Badge>
              }
            />

            <div className="w-full overflow-x-auto">
              <div className="flex min-w-[640px] flex-col gap-4">
                <div className="flex w-full items-start gap-3 rounded-[8px] bg-bg-subtle px-3.5 py-2.5 text-overline uppercase text-text-muted">
                  <span className="min-w-0 flex-1">Insumo</span>
                  <span className="w-[110px] shrink-0">Cantidad</span>
                  <span className="w-[120px] shrink-0">Unidad</span>
                  <span className="w-[170px] shrink-0">Stock disponible</span>
                  <span className="w-8 shrink-0" />
                </div>

                {lineas.map((linea) => {
                  const insumo = porId.get(linea.insumoId);
                  const activa = linea.key === lineaActiva?.key;
                  return (
                    <div
                      key={linea.key}
                      onFocusCapture={() => setSeleccionada(linea.key)}
                      onClick={() => setSeleccionada(linea.key)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md bg-bg-surface px-3.5",
                        activa ? "border-[1.5px] border-brand-primary py-[11.5px]" : "border border-border-default py-3",
                      )}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-accent-leaf-soft text-accent-leaf">
                          <Package size={16} aria-hidden />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <Select
                            aria-label="Insumo"
                            required
                            value={linea.insumoId}
                            onChange={(e) => updateLinea(linea.key, { insumoId: e.target.value })}
                            menuMinWidth={260}
                            triggerClassName="flex w-full min-w-0 cursor-pointer items-center gap-1 bg-transparent text-left text-small-medium text-text-primary outline-none"
                            renderValue={(etiqueta) => (
                              <>
                                <span className="min-w-0 flex-1 truncate">{etiqueta}</span>
                                <ChevronDown size={14} className="shrink-0 text-text-muted" aria-hidden />
                              </>
                            )}
                          >
                            <option value="" disabled>
                              Selecciona un insumo
                            </option>
                            {insumos.map((i) => (
                              <option key={i.id} value={i.id} disabled={i.id !== linea.insumoId && usados.has(i.id)}>
                                {i.nombre}
                              </option>
                            ))}
                          </Select>
                          <span className="truncate text-caption text-text-muted">{insumo?.categoria ?? "—"}</span>
                        </div>
                      </div>
                      <input
                        type="number"
                        min={0.01}
                        step={0.01}
                        max={insumo?.stockActual}
                        required
                        inputMode="decimal"
                        aria-label={`Cantidad de ${insumo?.nombre ?? "insumo"}`}
                        value={linea.cantidad}
                        onChange={(e) => updateLinea(linea.key, { cantidad: e.target.value })}
                        className={cn(inputClasses, "w-[110px] shrink-0")}
                      />
                      <Select
                        aria-label={`Unidad de ${insumo?.nombre ?? "insumo"}`}
                        value={insumo?.unidad ?? ""}
                        disabled={!insumo}
                        className="w-[120px] shrink-0"
                        triggerClassName={cn(inputClasses, "flex w-full cursor-pointer items-center gap-1 text-left disabled:cursor-not-allowed")}
                        renderValue={(etiqueta) => (
                          <>
                            <span className="min-w-0 flex-1 truncate">{etiqueta}</span>
                            <ChevronDown size={14} className="shrink-0 text-text-muted" aria-hidden />
                          </>
                        )}
                      >
                        {insumo ? <option value={insumo.unidad}>{NOMBRE_UNIDAD[insumo.unidad]}</option> : <option value="">—</option>}
                      </Select>
                      <div className="w-[170px] shrink-0">
                        {insumo ? <StockStatus insumo={insumo} /> : <span className="text-small-regular text-text-muted">—</span>}
                      </div>
                      <button
                        type="button"
                        aria-label={`Quitar ${insumo?.nombre ?? "línea"}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeLinea(linea.key);
                        }}
                        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-text-muted outline-none focus-visible:shadow-focus"
                      >
                        <X size={16} aria-hidden />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {campos.lineas && <p className="text-caption text-status-danger">{campos.lineas}</p>}

            <button
              type="button"
              onClick={addLinea}
              disabled={lineas.length >= insumos.length}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-border-strong px-3.5 py-3 text-small-medium text-brand-primary outline-none focus-visible:shadow-focus disabled:cursor-not-allowed"
            >
              <Plus size={16} aria-hidden />
              Agregar otro insumo
            </button>
          </Card>

          <Card className="w-full gap-[18px]">
            <CardHeader title="Datos de la entrega" />
            <div className="flex w-full flex-col gap-4 sm:flex-row">
              <Field
                type="date"
                label="Fecha de consumo *"
                required
                max={hoy}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                error={Boolean(campos.fecha)}
                helper={campos.fecha}
              />
              <Field
                type="select"
                label="Entregado por (Almacén) *"
                required
                value={entregadoPorId}
                onChange={(e) => setEntregadoPorId(e.target.value)}
                error={Boolean(campos.entregadoPor)}
                helper={campos.entregadoPor}
              >
                {almaceneros.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre} · {a.cargo}
                  </option>
                ))}
              </Field>
            </div>
            <Field
              label="Observaciones"
              maxLength={300}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
            />
          </Card>
        </form>

        <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
          {insumoActivo && lineaActiva && (
            <InsumoDetail insumo={insumoActivo} cantidad={Number(lineaActiva.cantidad) || 0} />
          )}

          <Card className="w-full gap-3.5">
            <CardHeader title="Resumen del consumo" />
            <SummaryList
              items={[
                { label: "Insumos", value: String(lineasConInsumo.length) },
                { label: "Sólidos", value: `${numero(totales.solidos)} kg` },
                { label: "Líquidos", value: `${numero(totales.liquidos)} L` },
                { label: "Atención", value: atencion?.codigo ?? "—" },
              ]}
            />
            <ButtonLink
              href={atencion ? `/historial?atencion=${atencion.codigo}` : "/historial"}
              variant="ghost"
              size="sm"
              icon={History}
            >
              Ver consumos anteriores
            </ButtonLink>
          </Card>
        </aside>
      </div>
    </>
  );
}
