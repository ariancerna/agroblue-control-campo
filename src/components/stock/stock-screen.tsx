"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Funnel,
  History,
  Package,
  Plus,
  Search,
  TriangleAlert,
} from "lucide-react";
import { cambiarEstadoSolicitud, registrarIngreso, solicitarReposicion } from "@/app/(app)/stock/actions";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Card, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { KpiCard } from "@/components/ui/kpi-card";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/cn";
import type { FilaInventario, FiltrosStock, Movimiento, NivelStock, Solicitud } from "@/lib/data/stock";

const NIVEL: Record<NivelStock, { label: string; tone: BadgeTone; chip: string; barra: string }> = {
  critico: { label: "Crítico", tone: "danger", chip: "bg-status-danger-soft text-status-danger", barra: "bg-status-danger" },
  bajo: { label: "Bajo", tone: "warning", chip: "bg-status-warning-soft text-status-warning", barra: "bg-status-warning" },
  disponible: { label: "Disponible", tone: "success", chip: "bg-accent-leaf-soft text-accent-leaf", barra: "bg-accent-leaf" },
};

const ESTADO_SOLICITUD: Record<Solicitud["estado"], { label: string; tone: BadgeTone }> = {
  PENDIENTE: { label: "Pendiente", tone: "warning" },
  APROBADA: { label: "Aprobada", tone: "info" },
  ATENDIDA: { label: "Atendida", tone: "success" },
  RECHAZADA: { label: "Rechazada", tone: "neutral" },
};

const MENSAJE_SOLICITUD: Record<Solicitud["estado"], string> = {
  PENDIENTE: "Solicitud reabierta",
  APROBADA: "Solicitud aprobada",
  ATENDIDA: "Solicitud marcada como atendida",
  RECHAZADA: "Solicitud rechazada",
};

const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

type OpcionInsumo = { id: string; nombre: string; codigo: string; abrev: string; stock: number; minimo: number; capacidad: number };

type StockScreenProps = {
  datos: {
    inventario: FilaInventario[];
    totalInventario: number;
    categorias: string[];
    opcionesInsumo: OpcionInsumo[];
    kpis: {
      registrados: { value: number; delta?: string; caption: string };
      disponibles: { value: number; delta?: string; caption: string };
      bajo: { value: number; caption: string };
      movimientos: { value: number; delta?: string; trend: "up" | "down"; caption: string };
    };
    bajoMinimo: number;
    alerta: string | null;
    solicitudesAbiertas: number;
    actualizado: string;
    recientes: Movimiento[];
    recientesSonDeHoy: boolean;
  };
  filtros: FiltrosStock;
  solicitudes: Solicitud[];
  kardex: Movimiento[];
  puedeEditar: boolean;
  abrirSolicitudes: boolean;
};

function FilaMovimiento({ m, conFecha = false }: { m: Movimiento; conFecha?: boolean }) {
  const entrada = m.tipo === "ENTRADA";
  return (
    <li className="flex w-full items-center gap-3">
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-2xl",
          entrada ? "bg-accent-leaf-soft text-accent-leaf" : "bg-brand-primary-soft text-brand-primary",
        )}
      >
        <ArrowLeft size={14} className={entrada ? "-rotate-90" : "rotate-90"} aria-hidden />
      </span>
      <div className="flex min-w-px flex-1 flex-col gap-px whitespace-nowrap">
        <p className="truncate text-small-medium text-text-primary">{m.insumo}</p>
        <p className="truncate text-caption text-text-muted">
          {conFecha ? `${m.fecha} · ` : ""}
          {m.detalle}
        </p>
      </div>
      <p className={cn("whitespace-nowrap text-small-medium", entrada ? "text-accent-leaf-strong" : "text-text-primary")}>
        {m.cantidad}
      </p>
    </li>
  );
}

export function StockScreen({ datos, filtros, solicitudes, kardex, puedeEditar, abrirSolicitudes }: StockScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [cargando, iniciar] = useTransition();
  const [busqueda, setBusqueda] = useState(filtros.q);
  const [verFiltros, setVerFiltros] = useState(Boolean(filtros.nivel || filtros.categoria));
  const [modal, setModal] = useState<"ingreso" | "reposicion" | "solicitudes" | "kardex" | null>(
    abrirSolicitudes ? "solicitudes" : null,
  );

  const navegar = (cambios: Partial<FiltrosStock>) => {
    const f = { ...filtros, ...cambios };
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    if (f.nivel) p.set("nivel", f.nivel);
    if (f.categoria) p.set("categoria", f.categoria);
    iniciar(() => router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false }));
  };

  useEffect(() => {
    if (busqueda.trim() === filtros.q) return;
    const t = setTimeout(() => navegar({ q: busqueda.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo reacciona al texto escrito
  }, [busqueda]);

  const { kpis } = datos;

  return (
    <>
      <PageHeader
        overline="Logística y almacén"
        title="Stock de insumos"
        description="Inventario del almacén central con alertas automáticas de reposición."
        actions={
          puedeEditar && (
            <>
              <Button variant="secondary" icon={Plus} onClick={() => setModal("ingreso")}>
                Registrar ingreso
              </Button>
              <Button icon={Package} onClick={() => setModal("reposicion")}>
                Solicitar reposición
              </Button>
            </>
          )
        }
      />

      {datos.bajoMinimo > 0 && (
        <div className="flex w-full flex-wrap items-center gap-3.5 rounded-lg border border-status-warning/30 bg-status-warning-soft px-5 py-3.5 sm:flex-nowrap">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-bg-surface text-status-warning">
            <TriangleAlert size={20} aria-hidden />
          </span>
          <div className="flex min-w-px flex-1 flex-col gap-0.5">
            <p className="text-body-semibold text-text-primary">
              {datos.bajoMinimo === 1
                ? "1 insumo está por debajo del stock mínimo"
                : `${datos.bajoMinimo} insumos están por debajo del stock mínimo`}
            </p>
            {datos.alerta && <p className="text-small-regular text-text-secondary">{datos.alerta}</p>}
          </div>
          {/* En celulares el botón baja a su propia fila para no apretar el texto. */}
          <Button variant="secondary" size="sm" icon={ChevronRight} className="w-full sm:w-auto" onClick={() => setModal("solicitudes")}>
            {datos.solicitudesAbiertas === 1 ? "Ver solicitud" : "Ver solicitudes"}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-4">
        <KpiCard tone="brand" icon={Package} label="Insumos registrados" {...kpis.registrados} />
        <KpiCard tone="leaf" icon={Check} label="Con stock disponible" {...kpis.disponibles} />
        <KpiCard tone="warning" icon={TriangleAlert} label="Stock crítico o bajo" {...kpis.bajo} />
        <KpiCard tone="info" icon={History} label="Movimientos del mes" {...kpis.movimientos} />
      </div>

      <div className="flex w-full flex-col items-start gap-5 xl:flex-row">
        <Card className={cn("w-full min-w-0 gap-3 transition-opacity xl:flex-1", cargando && "opacity-60")}>
          <CardHeader
            title="Inventario actual"
            description={`Almacén central · ${datos.actualizado}`}
            className="flex-wrap"
            action={
              <div className="flex w-full items-center gap-2.5 sm:w-auto">
                <label className="flex min-w-0 flex-1 cursor-text items-center gap-2 rounded-md border border-border-default bg-bg-surface px-3 py-2 focus-within:border-brand-primary focus-within:shadow-focus sm:w-[180px] sm:flex-none">
                  <Search size={16} className="shrink-0 text-text-muted" aria-hidden />
                  <input
                    type="search"
                    aria-label="Buscar insumo"
                    placeholder="Buscar insumo…"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-small-regular text-text-primary outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:appearance-none"
                  />
                </label>
                <Button variant="secondary" size="sm" icon={Funnel} aria-expanded={verFiltros} onClick={() => setVerFiltros((v) => !v)}>
                  Filtrar
                </Button>
              </div>
            }
          />

          {verFiltros && (
            <div className="flex w-full flex-wrap gap-3">
              <div className="w-full sm:w-[180px]">
                <Field type="select" label="Estado" value={filtros.nivel} onChange={(e) => navegar({ nivel: e.target.value as NivelStock | "" })}>
                  <option value="">Todos</option>
                  <option value="critico">Crítico</option>
                  <option value="bajo">Bajo</option>
                  <option value="disponible">Disponible</option>
                </Field>
              </div>
              <div className="w-full sm:w-[220px]">
                <Field type="select" label="Categoría" value={filtros.categoria} onChange={(e) => navegar({ categoria: e.target.value })}>
                  <option value="">Todas</option>
                  {datos.categorias.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Field>
              </div>
            </div>
          )}

          <div className="w-full overflow-x-auto">
            <div role="table" className="flex min-w-[680px] flex-col">
              <div role="row" className="flex w-full items-start gap-4 rounded-[8px] bg-bg-subtle px-4 py-2.5 text-overline uppercase text-text-muted">
                <span role="columnheader" className="min-w-px flex-1">Insumo</span>
                <span role="columnheader" className="w-[100px] shrink-0">Categoría</span>
                <span role="columnheader" className="w-[160px] shrink-0">Stock actual</span>
                <span role="columnheader" className="w-16 shrink-0">Mínimo</span>
                <span role="columnheader" className="w-24 shrink-0">Estado</span>
              </div>
              {datos.inventario.length === 0 && (
                <p className="px-4 py-8 text-center text-small-regular text-text-muted">No hay insumos que coincidan con la búsqueda.</p>
              )}
              {datos.inventario.map((i) => {
                const nivel = NIVEL[i.nivel];
                return (
                  <div role="row" key={i.id} className="flex w-full items-center gap-4 border-b border-border-default px-4 py-3 last:border-b-0">
                    <div role="cell" className="flex min-w-px flex-1 items-center gap-2.5">
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[8px]", nivel.chip)}>
                        <Package size={16} aria-hidden />
                      </span>
                      <div className="flex min-w-0 flex-col whitespace-nowrap">
                        <span className="truncate text-small-medium text-text-primary">{i.nombre}</span>
                        <span className="text-caption text-text-muted">{i.codigo}</span>
                      </div>
                    </div>
                    <span role="cell" className="w-[100px] shrink-0 truncate text-small-regular text-text-secondary" title={i.categoria}>
                      {i.categoria}
                    </span>
                    <div role="cell" className="flex w-[160px] shrink-0 flex-col gap-1.5">
                      <div className="flex items-start gap-1 whitespace-nowrap">
                        <span className="text-small-medium text-text-primary">
                          {num(i.stock)} {i.abrev}
                        </span>
                        <span className="text-caption text-text-muted">/ {num(i.capacidad)}</span>
                      </div>
                      <div className="relative h-1.5 w-[150px] rounded-[3px] bg-bg-canvas">
                        <div
                          className={cn("absolute top-0 left-0 h-1.5 rounded-[3px]", nivel.barra)}
                          style={{ width: `${Math.min(100, Math.max(2, (i.stock / i.capacidad) * 100))}%` }}
                        />
                        <div
                          className="absolute -top-0.5 h-2.5 w-0.5 bg-text-secondary"
                          style={{ left: `${Math.min(100, (i.minimo / i.capacidad) * 100)}%` }}
                          aria-hidden
                        />
                      </div>
                    </div>
                    <span role="cell" className="w-16 shrink-0 whitespace-nowrap text-small-regular text-text-secondary">
                      {num(i.minimo)} {i.abrev}
                    </span>
                    <div role="cell" className="w-24 shrink-0">
                      <Badge tone={nivel.tone}>{nivel.label}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="w-full shrink-0 gap-3.5 xl:w-[340px]">
          <CardHeader
            title="Movimientos recientes"
            description={datos.recientesSonDeHoy ? "Entradas y salidas de hoy" : "Últimas entradas y salidas"}
            action={
              <Button variant="ghost" size="sm" onClick={() => setModal("kardex")}>
                Ver todo
              </Button>
            }
          />
          {datos.recientes.length === 0 && <p className="text-small-regular text-text-muted">Aún no hay movimientos.</p>}
          <ul className="flex w-full flex-col gap-3.5">
            {datos.recientes.map((m) => (
              <FilaMovimiento key={m.id} m={m} conFecha={!datos.recientesSonDeHoy} />
            ))}
          </ul>
        </Card>
      </div>

      <FormularioStock
        tipo="ingreso"
        open={modal === "ingreso"}
        onClose={() => setModal(null)}
        insumos={datos.opcionesInsumo}
        onListo={(m) => {
          setModal(null);
          toast.success("Ingreso registrado", m.replace(/^Ingreso registrado: /, ""));
          router.refresh();
        }}
      />
      <FormularioStock
        tipo="reposicion"
        open={modal === "reposicion"}
        onClose={() => setModal(null)}
        insumos={datos.opcionesInsumo}
        onListo={(m) => {
          setModal(null);
          toast.success("Solicitud enviada", m);
          router.refresh();
        }}
      />

      <Dialog
        open={modal === "solicitudes"}
        onClose={() => setModal(null)}
        title="Solicitudes de reposición"
        description="Las automáticas se crean cuando un insumo baja del mínimo."
        className="max-w-[640px]"
      >
        <ListaSolicitudes solicitudes={solicitudes} puedeEditar={puedeEditar} onCambio={() => router.refresh()} />
      </Dialog>

      <Dialog
        open={modal === "kardex"}
        onClose={() => setModal(null)}
        title="Movimientos de stock"
        description={`Últimos ${kardex.length} movimientos del almacén`}
      >
        <ul className="flex w-full flex-col gap-3.5">
          {kardex.map((m) => (
            <FilaMovimiento key={m.id} m={m} conFecha />
          ))}
        </ul>
      </Dialog>
    </>
  );
}

function FormularioStock({
  tipo,
  open,
  onClose,
  insumos,
  onListo,
}: {
  tipo: "ingreso" | "reposicion";
  open: boolean;
  onClose: () => void;
  insumos: OpcionInsumo[];
  onListo: (mensaje: string) => void;
}) {
  const [insumoId, setInsumoId] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [guia, setGuia] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();
  const insumo = insumos.find((i) => i.id === insumoId);
  const ingreso = tipo === "ingreso";

  function elegir(id: string) {
    setInsumoId(id);
    const i = insumos.find((x) => x.id === id);
    // Sugerencia: completar hasta la capacidad del almacén.
    if (i && !ingreso) setCantidad(String(Math.max(Math.round(i.capacidad - i.stock), 0) || i.minimo));
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    iniciar(async () => {
      const r = ingreso
        ? await registrarIngreso({ insumoId, cantidad: Number(cantidad), guia })
        : await solicitarReposicion({ insumoId, cantidad: Number(cantidad) });
      if (!r.ok) return setError(r.error ?? "No se pudo guardar.");
      setInsumoId("");
      setCantidad("");
      setGuia("");
      onListo(r.mensaje ?? "Listo.");
    });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={ingreso ? "Registrar ingreso" : "Solicitar reposición"}
      description={ingreso ? "Mercadería recibida del proveedor con guía de remisión." : "Se notificará a Almacén y Administración."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={`form-${tipo}`} icon={Check} disabled={enviando}>
            {enviando ? "Guardando…" : ingreso ? "Registrar ingreso" : "Enviar solicitud"}
          </Button>
        </>
      }
    >
      <form id={`form-${tipo}`} onSubmit={enviar} className="flex flex-col gap-4">
        <Field type="select" label="Insumo *" required value={insumoId} onChange={(e) => elegir(e.target.value)}>
          <option value="" disabled>
            Selecciona un insumo
          </option>
          {insumos.map((i) => (
            <option key={i.id} value={i.id}>
              {i.codigo} · {i.nombre}
            </option>
          ))}
        </Field>
        {insumo && (
          <p className="text-caption text-text-muted">
            Stock actual: {num(insumo.stock)} {insumo.abrev} · mínimo {num(insumo.minimo)} {insumo.abrev} · capacidad {num(insumo.capacidad)}{" "}
            {insumo.abrev}
          </p>
        )}
        <Field
          label={`Cantidad${insumo ? ` (${insumo.abrev})` : ""} *`}
          inputType="number"
          inputMode="decimal"
          min={0.01}
          step={0.01}
          required
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
        />
        {ingreso && (
          <Field label="Guía de remisión *" placeholder="GR-0082" required value={guia} onChange={(e) => setGuia(e.target.value)} />
        )}
        {error && (
          <p role="alert" className="text-caption text-status-danger">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}

function ListaSolicitudes({
  solicitudes,
  puedeEditar,
  onCambio,
}: {
  solicitudes: Solicitud[];
  puedeEditar: boolean;
  onCambio: () => void;
}) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const cambiar = (id: string, estado: Solicitud["estado"]) =>
    iniciar(async () => {
      const r = await cambiarEstadoSolicitud(id, estado);
      if (!r.ok) return setError(r.error ?? "No se pudo actualizar.");
      toast.success(MENSAJE_SOLICITUD[estado]);
      onCambio();
    });

  if (solicitudes.length === 0) return <p className="text-small-regular text-text-muted">No hay solicitudes registradas.</p>;

  return (
    <>
      {error && <p className="text-caption text-status-danger">{error}</p>}
      <ul className="flex flex-col">
        {solicitudes.map((s) => {
          const estado = ESTADO_SOLICITUD[s.estado];
          const abierta = s.estado === "PENDIENTE" || s.estado === "APROBADA";
          return (
            <li key={s.id} className="flex flex-col gap-2 border-b border-border-default py-3 last:border-b-0">
              <div className="flex items-start gap-3">
                <div className="flex min-w-px flex-1 flex-col">
                  <p className="text-small-medium text-text-primary">
                    {s.insumo} · {s.cantidad}
                  </p>
                  <p className="text-caption text-text-muted">
                    {s.origen} · {s.fecha}
                  </p>
                </div>
                <Badge tone={estado.tone}>{estado.label}</Badge>
              </div>
              {puedeEditar && abierta && (
                <div className="flex flex-wrap gap-2">
                  {s.estado === "PENDIENTE" && (
                    <Button size="sm" variant="secondary" disabled={pendiente} onClick={() => cambiar(s.id, "APROBADA")}>
                      Aprobar
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" disabled={pendiente} onClick={() => cambiar(s.id, "ATENDIDA")}>
                    Marcar atendida
                  </Button>
                  <Button size="sm" variant="ghost" disabled={pendiente} onClick={() => cambiar(s.id, "RECHAZADA")}>
                    Rechazar
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
