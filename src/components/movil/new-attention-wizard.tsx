"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  ClipboardList,
  Droplet,
  Ellipsis,
  House,
  Leaf,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  SquarePen,
  TriangleAlert,
  WifiOff,
  X,
  type LucideIcon,
} from "lucide-react";
import { confirmarEvidencias, guardarAtencion } from "@/app/(app)/atenciones/actions";
import { guardarConsumo } from "@/app/(app)/insumos/actions";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import type { UnidadMedida } from "@/generated/prisma/enums";
import type { LoteOpcion, PersonaOpcion, TipoOpcion } from "@/lib/data/catalogos";
import { cn } from "@/lib/cn";
import { MAX_BYTES, MAX_FOTOS, MAX_MB, TIPOS_FOTO } from "@/lib/evidencias";
import { hoyIso, partesLocales } from "@/lib/fechas";
import { guardarEnvio, pedirAlmacenamientoPersistente, type EnvioPendiente } from "@/lib/offline/cola";
import { subirArchivo } from "@/lib/supabase/subir";
import { UNIDAD_CORTA } from "@/lib/unidades";
import { useEnLinea } from "./offline-banner";

const ICONO_TIPO: Record<string, LucideIcon> = {
  leaf: Leaf,
  droplet: Droplet,
  shield: ShieldCheck,
  package: Package,
  edit: SquarePen,
  more: Ellipsis,
};

/** Nombres cortos para la cuadrícula de labores del celular. */
const NOMBRE_CORTO: Record<string, string> = {
  "Riego tecnificado": "Riego",
  "Control fitosanitario": "Fitosanitario",
  Mantenimiento: "Mantenim.",
};

type InsumoMovil = { id: string; nombre: string; unidad: UnidadMedida; stockActual: number; stockMinimo: number };
type Foto = { id: string; file: File; url: string };
type Linea = { insumoId: string; cantidad: number };
type Guardado = {
  /** null: la atención quedó en el equipo y recibirá su código al sincronizarse. */
  codigo: string | null;
  tipo: string;
  hora: string;
  consumo: { codigo: string | null; lineas: number } | null;
  /** Lo que quedó guardado en el equipo para enviarse al recuperar la señal. */
  enEquipo: { atencion: boolean; fotos: number; consumo: boolean } | null;
};
type Final = {
  atencion: { id: string; codigo: string } | null;
  fotos: Foto[];
  consumo: EnvioPendiente["consumo"];
  consumoCodigo: string | null;
};

type WizardProps = {
  usuarioId: string;
  tipos: TipoOpcion[];
  lotes: LoteOpcion[];
  responsables: PersonaOpcion[];
  responsableInicial: string;
  loteInicial: string;
  fechaHoraInicial: string;
  insumos: InsumoMovil[];
  almaceneros: PersonaOpcion[];
  registraInsumos: boolean;
};

const redondear = (n: number) => Math.round(n * 100) / 100;
const ahoraLocal = () => `${hoyIso()}T${partesLocales(new Date()).hora}`;

export function NewAttentionWizard(props: WizardProps) {
  const { tipos, lotes, responsables, insumos, almaceneros, registraInsumos } = props;
  const router = useRouter();
  const enLinea = useEnLinea();
  const totalPasos = registraInsumos ? 3 : 2;

  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState<string | null>(null);
  const [campos, setCampos] = useState<Partial<Record<string, string>>>({});
  const [enviando, startTransition] = useTransition();

  // Paso 1 · atención
  const [clienteAtencion] = useState(() => crypto.randomUUID());
  const [tipoId, setTipoId] = useState(tipos[0]?.id ?? "");
  const [loteId, setLoteId] = useState(props.loteInicial);
  const [responsableId, setResponsableId] = useState(props.responsableInicial);
  const [fechaHora, setFechaHora] = useState(props.fechaHoraInicial);
  const [descripcion, setDescripcion] = useState("");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const fotoRef = useRef<HTMLInputElement>(null);
  const [atencion, setAtencion] = useState<{ id: string; codigo: string } | null>(null);
  // Sin señal: la atención se guarda en el equipo y se envía al recuperar la conexión.
  const [sinConexion, setSinConexion] = useState(false);
  const [fotosPendientes, setFotosPendientes] = useState<Foto[]>([]);
  const [maxFechaHora, setMaxFechaHora] = useState(props.fechaHoraInicial);

  // Paso 2 · insumos
  const [clienteConsumo] = useState(() => crypto.randomUUID());
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [entregadoPorId, setEntregadoPorId] = useState(almaceneros[0]?.id ?? "");
  const [elegirInsumo, setElegirInsumo] = useState(false);

  const [guardado, setGuardado] = useState<Guardado | null>(null);

  // Libera las vistas previas de las fotos.
  const fotosRef = useRef(fotos);
  useEffect(() => {
    fotosRef.current = fotos;
  }, [fotos]);
  useEffect(() => () => fotosRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  // Abierta sin señal, la pantalla puede venir de una copia guardada antes: la hora se toma del equipo.
  useEffect(() => {
    const ahora = ahoraLocal();
    if (ahora <= props.fechaHoraInicial) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la hora del equipo solo se conoce en el navegador
    setMaxFechaHora(ahora);
    setFechaHora((actual) => (actual === props.fechaHoraInicial ? ahora : actual));
  }, [props.fechaHoraInicial]);

  const tipo = tipos.find((t) => t.id === tipoId);
  const lote = lotes.find((l) => l.id === loteId);
  const hora = fechaHora.slice(11, 16);
  const pideResponsable = !props.responsableInicial;
  const sectores = useMemo(() => [...new Set(lotes.map((l) => l.sector))], [lotes]);

  const agregarFotos = (archivos: FileList | null) => {
    if (!archivos) return;
    const nuevas: Foto[] = [];
    for (const file of Array.from(archivos)) {
      if (!TIPOS_FOTO.includes(file.type)) return setError("Las fotos deben ser JPG o PNG.");
      if (file.size > MAX_BYTES) return setError(`Cada foto debe pesar como máximo ${MAX_MB} MB.`);
      nuevas.push({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) });
    }
    if (fotos.length + nuevas.length > MAX_FOTOS) return setError(`Puedes adjuntar hasta ${MAX_FOTOS} fotos.`);
    setError(null);
    setFotos((f) => [...f, ...nuevas]);
  };

  const quitarFoto = (id: string) =>
    setFotos((f) => {
      const foto = f.find((x) => x.id === id);
      if (foto) URL.revokeObjectURL(foto.url);
      return f.filter((x) => x.id !== id);
    });

  /** Pasa las fotos a la lista de las que se enviarán desde el equipo. */
  const dejarFotosPendientes = (pendientes: Foto[]) => {
    pendientes.forEach((f) => URL.revokeObjectURL(f.url));
    setFotos((actual) => actual.filter((f) => !pendientes.includes(f)));
    setFotosPendientes((actual) => [...actual, ...pendientes]);
    return [...fotosPendientes, ...pendientes];
  };

  /** Validación previa para guardar sin señal (el servidor vuelve a validar al sincronizar). */
  const validarSinConexion = () => {
    const c: Record<string, string> = {};
    if (!tipos.some((t) => t.id === tipoId)) c.tipo = "Selecciona el tipo de atención.";
    if (!lote) c.lote = "Selecciona el lote.";
    if (!responsableId) c.responsable = "Selecciona el responsable.";
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(fechaHora)) c.fecha = "Indica la fecha y hora.";
    else if (fechaHora.slice(0, 10) > hoyIso()) c.fecha = "La fecha no puede ser futura.";
    if (descripcion.trim().length < 10) c.descripcion = "Describe el trabajo realizado (mínimo 10 caracteres).";
    return c;
  };

  /** Termina el registro: lo que no llegó al servidor se guarda en el equipo para enviarse después. */
  const finalizar = async ({ atencion: creada, fotos: pendientes, consumo, consumoCodigo }: Final) => {
    const enEquipo = !creada || pendientes.length > 0 || consumo !== null;
    if (enEquipo) {
      const envio: EnvioPendiente = {
        id: clienteAtencion,
        usuarioId: props.usuarioId,
        creadoEn: Date.now(),
        estado: "pendiente",
        intentos: 0,
        proximoIntento: 0,
        error: null,
        resumen: { tipo: tipo?.nombre ?? "Atención", lugar: lote ? `${lote.sector} · ${lote.nombre}` : "" },
        atencion: { fecha: fechaHora.slice(0, 10), hora, tipoId, loteId, responsableId, descripcion: descripcion.trim() },
        sinConexion: !creada,
        creada,
        fotos: pendientes.map((f) => ({ id: f.id, nombre: f.file.name, tipo: f.file.type, tamano: f.file.size, blob: f.file })),
        consumo,
        consumoCodigo,
      };
      try {
        await guardarEnvio(envio);
        pedirAlmacenamientoPersistente();
      } catch {
        return setError("No se pudo guardar en el equipo. Libera espacio en el celular o inténtalo con señal.");
      }
    }
    const totalInsumos = consumo?.lineas.length ?? (consumoCodigo ? lineas.length : 0);
    setGuardado({
      codigo: creada?.codigo ?? null,
      tipo: tipo?.nombre ?? "",
      hora,
      consumo: totalInsumos ? { codigo: consumoCodigo, lineas: totalInsumos } : null,
      enEquipo: enEquipo ? { atencion: !creada, fotos: pendientes.length, consumo: consumo !== null } : null,
    });
    setPaso(3);
  };

  const continuar = () => {
    const fd = new FormData();
    fd.set("accion", "registrar");
    fd.set("origen", "MOVIL");
    fd.set("clienteId", clienteAtencion);
    if (atencion) fd.set("atencionId", atencion.id);
    fd.set("fecha", fechaHora.slice(0, 10));
    fd.set("hora", hora);
    fd.set("tipoId", tipoId);
    fd.set("loteId", loteId);
    fd.set("responsableId", responsableId);
    fd.set("descripcion", descripcion);
    const porSubir = fotos;

    setError(null);
    startTransition(async () => {
      // Con señal se envía de inmediato; si no hay señal o el servidor no responde, se guarda en el equipo.
      let r: Awaited<ReturnType<typeof guardarAtencion>> | null = null;
      if (navigator.onLine && !sinConexion) {
        try {
          r = await guardarAtencion(
            fd,
            porSubir.map((f) => ({ nombre: f.file.name, tipo: f.file.type, tamano: f.file.size })),
          );
        } catch {
          r = null;
        }
      }
      if (r && !r.ok) {
        setCampos(r.campos ?? {});
        return setError(r.error);
      }

      if (r) {
        setCampos({});
        const creada = { id: r.atencionId, codigo: r.codigo };
        setAtencion(creada);

        let pendientes = fotosPendientes;
        if (r.subidas.length) {
          const subidas = await Promise.all(
            r.subidas.map(async (s, i) => ((await subirArchivo(s, porSubir[i].file).catch(() => false)) ? s : null)),
          );
          const ok = subidas.filter((s) => s !== null);
          const confirmadas = ok.length ? await confirmarEvidencias(r.atencionId, ok).catch(() => null) : { ok: true };
          // Las fotos que no se pudieron subir se enviarán desde el equipo al recuperar la señal.
          const fallidas = porSubir.filter((_, i) => !subidas[i] || !confirmadas?.ok);
          setFotos((actual) => actual.filter((f) => !porSubir.includes(f) || fallidas.includes(f)));
          porSubir.filter((f) => !fallidas.includes(f)).forEach((f) => URL.revokeObjectURL(f.url));
          if (fallidas.length) pendientes = dejarFotosPendientes(fallidas);
        }

        if (registraInsumos) return setPaso(2);
        return finalizar({ atencion: creada, fotos: pendientes, consumo: null, consumoCodigo: null });
      }

      // Sin señal.
      if (atencion) {
        // La atención ya se había enviado: solo las fotos nuevas quedan para después.
        const pendientes = dejarFotosPendientes(porSubir);
        setError("Sin conexión: los cambios en la atención no se guardaron. Las fotos nuevas se enviarán al recuperar la señal.");
        if (registraInsumos) return setPaso(2);
        return finalizar({ atencion, fotos: pendientes, consumo: null, consumoCodigo: null });
      }
      const c = validarSinConexion();
      if (Object.keys(c).length) {
        setCampos(c);
        return setError("Revisa los campos marcados.");
      }
      setCampos({});
      setSinConexion(true);
      const pendientes = dejarFotosPendientes(porSubir);
      if (registraInsumos) return setPaso(2);
      return finalizar({ atencion: null, fotos: pendientes, consumo: null, consumoCodigo: null });
    });
  };

  const guardarRegistro = () => {
    const consumo = lineas.length ? { clienteId: clienteConsumo, entregadoPorId, lineas } : null;
    setError(null);
    startTransition(async () => {
      if (!consumo) return finalizar({ atencion, fotos: fotosPendientes, consumo: null, consumoCodigo: null });

      if (atencion && navigator.onLine) {
        let r: Awaited<ReturnType<typeof guardarConsumo>> | null = null;
        try {
          r = await guardarConsumo(
            { atencion: atencion.codigo, fecha: fechaHora.slice(0, 10), entregadoPorId, observaciones: "", clienteId: clienteConsumo, origen: "MOVIL" },
            lineas,
          );
        } catch {
          r = null;
        }
        if (r && !r.ok) {
          setCampos(r.campos ?? {});
          return setError(r.campos?.lineas ?? r.campos?.entregadoPor ?? r.error);
        }
        if (r) return finalizar({ atencion, fotos: fotosPendientes, consumo: null, consumoCodigo: r.codigo });
      }

      // Sin señal: los insumos se guardan en el equipo (el stock se valida al sincronizar).
      if (lineas.some((l) => !(l.cantidad > 0))) return setError("Indica una cantidad mayor que cero en cada insumo.");
      if (!almaceneros.some((a) => a.id === entregadoPorId)) return setError("Selecciona quién entregó los insumos.");
      return finalizar({ atencion, fotos: fotosPendientes, consumo, consumoCodigo: null });
    });
  };

  const cambiarCantidad = (insumoId: string, cantidad: number) =>
    setLineas((ls) => ls.map((l) => (l.insumoId === insumoId ? { ...l, cantidad: Math.max(0, redondear(cantidad)) } : l)));

  if (paso === 3 && guardado) return <Confirmacion guardado={guardado} />;

  const titulo = paso === 1 ? "Nueva atención" : "Insumos utilizados";
  const disponibles = insumos.filter((i) => !lineas.some((l) => l.insumoId === i.id));

  return (
    <div className="flex min-h-dvh flex-col bg-bg-canvas lg:min-h-full">
      <header className="sticky top-0 z-20 flex flex-col gap-3 border-b border-border-default bg-bg-surface pt-[calc(env(safe-area-inset-top)+12px)] pb-4">
        <div className="mx-auto flex w-full max-w-[560px] items-center gap-3 px-5">
          <button
            type="button"
            onClick={() => (paso === 2 ? setPaso(1) : router.back())}
            aria-label={paso === 2 ? "Volver a los datos de la atención" : "Volver"}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[12px] bg-bg-canvas text-text-primary outline-none focus-visible:shadow-focus"
          >
            <ArrowLeft size={20} aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate text-h3 text-text-primary">{titulo}</h1>
            <p className="text-caption text-text-muted">
              Paso {paso} de {totalPasos}
            </p>
          </div>
          <Link
            href="/panel"
            aria-label="Cerrar"
            className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-bg-canvas text-text-secondary outline-none focus-visible:shadow-focus"
          >
            <X size={18} aria-hidden />
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-[560px] items-start gap-1.5 px-5" aria-hidden>
          {Array.from({ length: totalPasos }, (_, i) => (
            <span key={i} className={cn("h-1 min-w-px flex-1 rounded-[2px]", i < paso ? "bg-brand-primary" : "bg-border-default")} />
          ))}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col px-5 pt-4 pb-5" aria-busy={enviando}>
        {paso === 1 ? (
          <div className="flex flex-col gap-3.5">
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2.5 text-small-medium text-text-primary">¿Qué labor realizaste?</legend>
              <div role="radiogroup" className="grid grid-cols-3 gap-2.5">
                {tipos.map((t) => {
                  const Icono = ICONO_TIPO[t.icono] ?? Ellipsis;
                  const activo = t.id === tipoId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={activo}
                      aria-label={t.nombre}
                      onClick={() => setTipoId(t.id)}
                      className={cn(
                        "flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-lg px-2 py-2.5 outline-none focus-visible:shadow-focus",
                        activo
                          ? "border-[1.5px] border-brand-primary bg-brand-primary-soft text-brand-primary"
                          : "border border-border-default bg-bg-surface text-text-secondary",
                      )}
                    >
                      <Icono size={22} className={activo ? "text-brand-primary" : undefined} aria-hidden />
                      <span className="max-w-full truncate text-caption">{NOMBRE_CORTO[t.nombre] ?? t.nombre}</span>
                    </button>
                  );
                })}
              </div>
              {campos.tipo && <p className="text-caption text-status-danger">{campos.tipo}</p>}
            </fieldset>

            <Field
              type="select"
              label="Sector y lote *"
              value={loteId}
              onChange={(e) => setLoteId(e.target.value)}
              error={Boolean(campos.lote)}
              helper={campos.lote}
            >
              {sectores.map((s) => (
                <optgroup key={s} label={s}>
                  {lotes
                    .filter((l) => l.sector === s)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.sector} · {l.nombre}
                      </option>
                    ))}
                </optgroup>
              ))}
            </Field>

            {pideResponsable && (
              <Field
                type="select"
                label="Responsable *"
                value={responsableId}
                onChange={(e) => setResponsableId(e.target.value)}
                error={Boolean(campos.responsable)}
                helper={campos.responsable}
              >
                <option value="">Seleccionar</option>
                {responsables.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre} · {r.cargo}
                  </option>
                ))}
              </Field>
            )}

            <Field
              type="date"
              inputType="datetime-local"
              label="Fecha y hora *"
              value={fechaHora}
              max={maxFechaHora}
              onChange={(e) => setFechaHora(e.target.value)}
              error={Boolean(campos.fecha || campos.hora)}
              helper={campos.fecha ?? campos.hora}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="descripcion-movil" className="text-small-medium text-text-primary">
                Descripción *
              </label>
              <div
                className={cn(
                  "flex rounded-md border bg-bg-surface px-3.5 py-3 focus-within:shadow-focus",
                  campos.descripcion ? "border-status-danger" : "border-border-default focus-within:border-brand-primary",
                )}
              >
                <textarea
                  id="descripcion-movil"
                  rows={2}
                  maxLength={500}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="¿Qué trabajo se realizó?"
                  className="min-h-11 w-full resize-none bg-transparent text-body-regular text-text-primary outline-none field-sizing-content placeholder:text-text-muted"
                />
              </div>
              {campos.descripcion && <p className="text-caption text-status-danger">{campos.descripcion}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-small-medium text-text-primary">Evidencia (opcional)</span>
              <div className="flex flex-wrap items-start gap-2.5">
                {fotos.length < MAX_FOTOS && (
                  <button
                    type="button"
                    onClick={() => fotoRef.current?.click()}
                    className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-dashed border-border-strong bg-bg-subtle text-brand-primary outline-none focus-visible:shadow-focus"
                  >
                    <Camera size={22} aria-hidden />
                    <span className="text-caption">Foto</span>
                  </button>
                )}
                {fotos.map((f, i) => (
                  <div key={f.id} className="relative size-20 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) */}
                    <img src={f.url} alt={`Evidencia ${i + 1}`} className="size-full rounded-lg object-cover" />
                    <button
                      type="button"
                      onClick={() => quitarFoto(f.id)}
                      aria-label={`Quitar evidencia ${i + 1}`}
                      className="absolute -top-1.5 -right-1.5 flex size-6 cursor-pointer items-center justify-center rounded-full border border-border-default bg-bg-surface text-text-secondary outline-none focus-visible:shadow-focus"
                    >
                      <X size={12} aria-hidden />
                    </button>
                  </div>
                ))}
              </div>
              <input
                ref={fotoRef}
                type="file"
                accept={TIPOS_FOTO.join(",")}
                capture="environment"
                multiple
                className="hidden"
                onChange={(e) => {
                  agregarFotos(e.target.files);
                  e.target.value = "";
                }}
              />
              {campos.evidencias && <p className="text-caption text-status-danger">{campos.evidencias}</p>}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-[18px]">
            <div className="flex items-center gap-3 rounded-lg bg-brand-primary-soft p-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand-primary text-text-on-brand">
                <ClipboardList size={18} aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-small-medium text-text-primary">
                  {atencion?.codigo ?? "Por sincronizar"} · {tipo?.nombre}
                </span>
                <span className="truncate text-caption text-text-secondary">
                  {lote ? `${lote.sector} · ${lote.nombre}` : ""} · {hora}
                </span>
              </div>
            </div>

            <div className="flex items-center">
              <h2 className="text-h3 text-text-primary">Insumos agregados</h2>
              <span className="h-px min-w-px flex-1" aria-hidden />
              <Badge tone="neutral">{lineas.length}</Badge>
            </div>

            {lineas.map((l) => {
              const insumo = insumos.find((i) => i.id === l.insumoId);
              if (!insumo) return null;
              const unidad = UNIDAD_CORTA[insumo.unidad];
              const bajo = insumo.stockActual < insumo.stockMinimo;
              const queda = redondear(insumo.stockActual - l.cantidad);
              return (
                <div key={l.insumoId} className="flex flex-col gap-3 rounded-[16px] border border-border-default bg-bg-surface p-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent-leaf-soft text-accent-leaf-strong">
                      <Package size={18} aria-hidden />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-small-medium text-text-primary">{insumo.nombre}</span>
                      <span className={cn("text-caption", bajo ? "text-status-warning" : "text-text-muted")}>
                        Stock: {insumo.stockActual} {unidad}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLineas((ls) => ls.filter((x) => x.insumoId !== l.insumoId))}
                      aria-label={`Quitar ${insumo.nombre}`}
                      className="shrink-0 cursor-pointer rounded-[4px] text-text-muted outline-none focus-visible:shadow-focus"
                    >
                      <X size={18} aria-hidden />
                    </button>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-small-regular text-text-secondary">Cantidad</span>
                    <span className="h-px min-w-px flex-1" aria-hidden />
                    <div className="flex items-center rounded-[12px] border border-border-default">
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(l.insumoId, l.cantidad - 1)}
                        aria-label="Disminuir cantidad"
                        className="flex size-10 cursor-pointer items-center justify-center rounded-[12px] text-h3 text-text-secondary outline-none focus-visible:shadow-focus"
                      >
                        –
                      </button>
                      <label className="flex h-10 w-[72px] items-center justify-center gap-1">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          value={l.cantidad || ""}
                          onChange={(e) => cambiarCantidad(l.insumoId, Number(e.target.value))}
                          aria-label={`Cantidad de ${insumo.nombre}`}
                          className="w-10 bg-transparent text-right text-body-semibold text-text-primary outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-caption text-text-muted">{unidad}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(l.insumoId, l.cantidad + 1)}
                        aria-label="Aumentar cantidad"
                        className="flex size-10 cursor-pointer items-center justify-center rounded-[12px] text-brand-primary outline-none focus-visible:shadow-focus"
                      >
                        <Plus size={18} aria-hidden />
                      </button>
                    </div>
                  </div>
                  {l.cantidad > insumo.stockActual ? (
                    <Aviso>
                      Supera el stock disponible ({insumo.stockActual} {unidad})
                    </Aviso>
                  ) : (
                    l.cantidad > 0 &&
                    queda < insumo.stockMinimo && (
                      <Aviso>
                        Quedará por debajo del mínimo ({insumo.stockMinimo} {unidad})
                      </Aviso>
                    )
                  )}
                </div>
              );
            })}

            {disponibles.length > 0 && (
              <button
                type="button"
                onClick={() => setElegirInsumo(true)}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-border-strong p-3.5 text-brand-primary outline-none focus-visible:shadow-focus"
              >
                <Plus size={18} aria-hidden />
                <span className="text-small-medium">Agregar insumo</span>
              </button>
            )}

            {lineas.length > 0 && (
              <Field
                type="select"
                label="Entregado por"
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
            )}

            <Dialog open={elegirInsumo} onClose={() => setElegirInsumo(false)} title="Agregar insumo" description="Elige el insumo utilizado">
              <ul className="-mx-2 flex flex-col">
                {disponibles.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setLineas((ls) => [...ls, { insumoId: i.id, cantidad: 1 }]);
                        setElegirInsumo(false);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2 py-2.5 text-left outline-none hover:bg-bg-subtle focus-visible:bg-bg-subtle"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent-leaf-soft text-accent-leaf-strong">
                        <Package size={18} aria-hidden />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-small-medium text-text-primary">{i.nombre}</span>
                        <span className={cn("text-caption", i.stockActual < i.stockMinimo ? "text-status-warning" : "text-text-muted")}>
                          Stock: {i.stockActual} {UNIDAD_CORTA[i.unidad]}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Dialog>
          </div>
        )}
      </main>

      <footer className="sticky bottom-0 z-20 border-t border-border-default bg-bg-surface pt-3.5 pb-[max(30px,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2.5 px-5">
          {(!enLinea || (paso === 2 && !atencion)) && (
            <p className="flex items-center gap-1.5 text-caption text-text-muted">
              <WifiOff size={14} className="shrink-0" aria-hidden />
              {paso === 1 ? "Sin señal: se guardará en el equipo" : "Se sincronizará al recuperar la señal"}
            </p>
          )}
          {error && (
            <p role="alert" className="text-caption text-status-danger">
              {error}
            </p>
          )}
          {paso === 1 ? (
            <Button type="button" size="lg" icon={ChevronRight} className="w-full" disabled={enviando} onClick={continuar}>
              {enviando ? "Guardando…" : registraInsumos ? "Continuar a insumos" : enLinea ? "Guardar registro" : "Guardar en el equipo"}
            </Button>
          ) : (
            <Button type="button" size="lg" icon={Check} className="w-full" disabled={enviando} onClick={guardarRegistro}>
              {enviando ? "Guardando…" : enLinea && atencion ? "Guardar registro" : "Guardar en el equipo"}
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}

function Aviso({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 rounded-md bg-status-warning-soft px-2.5 py-2 text-caption text-status-warning">
      <TriangleAlert size={14} className="shrink-0" aria-hidden />
      {children}
    </p>
  );
}

function Confirmacion({ guardado }: { guardado: Guardado }) {
  const insumos = guardado.consumo?.lineas ?? 0;
  const { enEquipo } = guardado;
  const conInsumos = insumos === 1 ? "su insumo" : `sus ${insumos} insumos`;

  let titulo = "¡Atención guardada!";
  let detalle =
    insumos > 0
      ? `${guardado.codigo} y ${conInsumos} se registraron correctamente.`
      : `${guardado.codigo} se registró correctamente.`;
  if (enEquipo?.atencion) {
    titulo = "¡Guardada en el equipo!";
    detalle = `${insumos > 0 ? `La atención y ${conInsumos} se enviarán` : "La atención se enviará"} automáticamente al recuperar la señal. Puedes ver su estado en Inicio.`;
  } else if (enEquipo) {
    const faltan = [
      enEquipo.fotos > 0 && (enEquipo.fotos === 1 ? "1 foto" : `${enEquipo.fotos} fotos`),
      enEquipo.consumo && "los insumos",
    ].filter(Boolean);
    detalle = `${guardado.codigo} se registró. ${faltan.join(" y ")} se enviarán al recuperar la señal.`;
    detalle = detalle.charAt(0).toUpperCase() + detalle.slice(1);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg-surface lg:min-h-full">
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center gap-[22px] px-6 pt-[calc(env(safe-area-inset-top)+48px)] pb-6">
        <div className="flex size-40 items-center justify-center rounded-full bg-accent-leaf-soft" aria-hidden>
          <span className="flex size-28 items-center justify-center rounded-full bg-accent-leaf text-text-on-brand shadow-success">
            <Check size={52} />
          </span>
        </div>
        <div className="flex max-w-[320px] flex-col items-center gap-2 text-center">
          <h1 className="text-h1 text-text-primary">{titulo}</h1>
          <p className="text-body-regular text-text-secondary">{detalle}</p>
        </div>
        <section aria-label="Registros guardados" className="flex w-full flex-col gap-2.5 rounded-[16px] bg-bg-canvas p-4">
          <div className="flex items-center gap-2">
            {enEquipo ? (
              <WifiOff size={16} className="shrink-0 text-status-warning" aria-hidden />
            ) : (
              <RefreshCw size={16} className="shrink-0 text-accent-leaf" aria-hidden />
            )}
            <span className="text-small-medium text-text-primary">{enEquipo ? "Registros por sincronizar" : "Registros guardados"}</span>
            <span className="h-px min-w-px flex-1" aria-hidden />
            <Badge tone={enEquipo ? "warning" : "success"}>{guardado.consumo ? 2 : 1}</Badge>
          </div>
          <Registro icono={ClipboardList} codigo={guardado.codigo} detalle={guardado.tipo} hora={guardado.hora} />
          {guardado.consumo && (
            <Registro
              icono={Package}
              codigo={guardado.consumo.codigo}
              detalle={guardado.consumo.lineas === 1 ? "1 insumo" : `${guardado.consumo.lineas} insumos`}
              hora={guardado.hora}
            />
          )}
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-[560px] flex-col gap-2.5 px-6 pt-4 pb-[max(34px,env(safe-area-inset-bottom))]">
        <ButtonLink href="/panel" size="lg" icon={House} className="w-full">
          Volver al inicio
        </ButtonLink>
        {/* Navegación completa: el asistente empieza de cero. */}
        <ButtonAnchor href="/atenciones/nueva" size="lg" variant="secondary" icon={ClipboardList} className="w-full">
          Registrar otra atención
        </ButtonAnchor>
      </footer>
    </div>
  );
}

function Registro({ icono: Icono, codigo, detalle, hora }: { icono: LucideIcon; codigo: string | null; detalle: string; hora: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-[12px] bg-bg-surface px-3 py-2.5">
      <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[8px] bg-brand-primary-soft text-brand-primary">
        <Icono size={15} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        {codigo ? (
          <span className="truncate text-small-medium text-brand-primary">{codigo}</span>
        ) : (
          <span className="truncate text-small-medium text-status-warning">Por sincronizar</span>
        )}
        <span className="truncate text-caption text-text-muted">{detalle}</span>
      </span>
      <span className="shrink-0 text-caption text-text-muted">{hora}</span>
    </div>
  );
}
