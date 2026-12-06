"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Droplet,
  Ellipsis,
  Leaf,
  Package,
  ShieldCheck,
  SquarePen,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { confirmarEvidencias, guardarAtencion } from "@/app/(app)/atenciones/actions";
import { AvatarGroup } from "@/components/ui/avatar-group";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Card, CardHeader } from "@/components/ui/card";
import { ChoiceChip } from "@/components/ui/choice-chip";
import { Field } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Stepper } from "@/components/ui/stepper";
import { SummaryList } from "@/components/ui/summary-list";
import { TextareaField } from "@/components/ui/textarea-field";
import type { CatalogosAtencion } from "@/lib/data/catalogos";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { EvidenceUpload, type Evidencia } from "./evidence-upload";

const tipoIcons: Record<string, LucideIcon> = {
  leaf: Leaf,
  droplet: Droplet,
  shield: ShieldCheck,
  package: Package,
  edit: SquarePen,
  more: Ellipsis,
};

const DESCRIPCION_MAX = 500;
const BUCKET = "evidencias";

const pasos = [
  { title: "Datos de la atención", description: "En curso" },
  { title: "Insumos utilizados", description: "Siguiente" },
  { title: "Confirmación", description: "Revisión final" },
];

/** Horas de inicio cada 5 minutos entre las 05:00 y las 19:00. */
const horasInicio = Array.from({ length: (19 - 5) * 12 + 1 }, (_, i) => {
  const minutos = 5 * 60 + i * 5;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  const valor = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const etiqueta = `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
  return { valor, etiqueta };
});

function formatFecha(iso: string) {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : "—";
}

function listaTrabajadores(nombres: string[], visibles = 5) {
  if (nombres.length === 0) return "Aún no hay operarios asignados.";
  const mostrados = nombres.slice(0, visibles);
  const resto = nombres.length - mostrados.length;
  if (resto <= 0) return mostrados.join(", ");
  return `${mostrados.join(", ")} y ${resto} más`;
}

export type ValoresAtencion = {
  atencionId?: string;
  fecha: string;
  hora: string;
  tipoId: string;
  loteId: string;
  responsableId: string;
  area: string;
  descripcion: string;
  trabajadores: string[];
  evidencias: Evidencia[];
};

type AttentionFormProps = {
  codigo: string;
  catalogos: CatalogosAtencion;
  inicial: ValoresAtencion;
  hoy: string;
  /** Si el perfil puede registrar insumos, al guardar se continúa en ese paso. */
  siguienteInsumos: boolean;
  /** Edición de una atención ya registrada (no admite borrador). */
  editando?: boolean;
};

export function AttentionForm({
  codigo: codigoInicial,
  catalogos,
  inicial,
  hoy,
  siguienteInsumos,
  editando = false,
}: AttentionFormProps) {
  const router = useRouter();
  const [enviando, iniciarEnvio] = useTransition();
  const [clienteId] = useState(() => crypto.randomUUID());
  const [atencionId, setAtencionId] = useState(inicial.atencionId);
  const [codigo, setCodigo] = useState(codigoInicial);

  const [fecha, setFecha] = useState(inicial.fecha);
  const [hora, setHora] = useState(inicial.hora);
  const [tipoId, setTipoId] = useState(inicial.tipoId);
  const [loteId, setLoteId] = useState(inicial.loteId);
  const [sector, setSector] = useState(
    catalogos.lotes.find((l) => l.id === inicial.loteId)?.sector ?? catalogos.sectores[0] ?? "",
  );
  const [responsableId, setResponsableId] = useState(inicial.responsableId);
  const [area, setArea] = useState(inicial.area);
  const [descripcion, setDescripcion] = useState(inicial.descripcion);
  const [trabajadores, setTrabajadores] = useState<string[]>(inicial.trabajadores);
  const [editandoTrabajadores, setEditandoTrabajadores] = useState(false);
  const [evidencias, setEvidencias] = useState<Evidencia[]>(inicial.evidencias);

  const [error, setError] = useState<string | null>(null);
  const [campos, setCampos] = useState<Partial<Record<string, string>>>({});
  const [aviso, setAviso] = useState<string | null>(null);

  const lotesDelSector = useMemo(() => catalogos.lotes.filter((lote) => lote.sector === sector), [catalogos, sector]);
  const lote = catalogos.lotes.find((l) => l.id === loteId);
  const tipoNombre = catalogos.tipos.find((t) => t.id === tipoId)?.nombre ?? "—";
  const responsable = catalogos.responsables.find((r) => r.id === responsableId);
  const nombresTrabajadores = catalogos.trabajadores.filter((t) => trabajadores.includes(t.id)).map((t) => t.nombre);

  function handleSectorChange(value: string) {
    setSector(value);
    setLoteId(catalogos.lotes.find((l) => l.sector === value)?.id ?? "");
  }

  function alternarTrabajador(id: string) {
    setTrabajadores((actual) => (actual.includes(id) ? actual.filter((t) => t !== id) : [...actual, id]));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const accion = submitter?.value === "borrador" ? "borrador" : "guardar";

    const formData = new FormData();
    formData.set("accion", accion);
    formData.set("clienteId", clienteId);
    if (atencionId) formData.set("atencionId", atencionId);
    formData.set("fecha", fecha);
    formData.set("hora", hora);
    formData.set("tipoId", tipoId);
    formData.set("loteId", loteId);
    formData.set("responsableId", responsableId);
    formData.set("area", area);
    formData.set("descripcion", descripcion);
    trabajadores.forEach((id) => formData.append("trabajadores", id));

    const nuevas = evidencias.filter((e) => e.file);
    const fotos = nuevas.map((e) => ({ nombre: e.nombre, tipo: e.file!.type, tamano: e.file!.size }));

    setError(null);
    setAviso(null);
    iniciarEnvio(async () => {
      const resultado = await guardarAtencion(formData, fotos);
      if (!resultado.ok) {
        setError(resultado.error);
        setCampos(resultado.campos ?? {});
        return;
      }
      setCampos({});
      setAtencionId(resultado.atencionId);
      setCodigo(resultado.codigo);

      // Fotos: directo del navegador al bucket privado con las URL firmadas.
      let fallidas = 0;
      if (resultado.subidas.length) {
        const storage = createSupabaseBrowserClient().storage.from(BUCKET);
        const subidas = await Promise.all(
          resultado.subidas.map(async (subida, i) => {
            const { error: errorSubida } = await storage.uploadToSignedUrl(subida.path, subida.token, nuevas[i].file!, {
              contentType: nuevas[i].file!.type,
            });
            return errorSubida ? null : subida;
          }),
        );
        const ok = subidas.filter((s) => s !== null);
        fallidas = subidas.length - ok.length;
        if (ok.length) await confirmarEvidencias(resultado.atencionId, ok);
        // Las que ya se subieron quedan como guardadas (sin archivo pendiente).
        setEvidencias((actual) =>
          actual.map((e) => {
            const i = nuevas.indexOf(e);
            return i >= 0 && subidas[i] ? { nombre: e.nombre, src: e.src } : e;
          }),
        );
      }

      if (resultado.borrador) {
        setAviso(
          `Borrador ${resultado.codigo} guardado.${fallidas ? ` ${fallidas} foto(s) no se pudieron subir.` : ""}`,
        );
        router.replace(`/atenciones?borrador=${resultado.codigo}`, { scroll: false });
        return;
      }
      if (fallidas) {
        setAviso(`Atención ${resultado.codigo} guardada, pero ${fallidas} foto(s) no se pudieron subir.`);
        return;
      }
      router.push(
        siguienteInsumos && !editando
          ? `/insumos?atencion=${resultado.codigo}&nueva=1`
          : `/historial?atencion=${resultado.codigo}`,
      );
    });
  }

  return (
    <>
      <PageHeader
        overline={editando ? `Atenciones · Editar ${codigo}` : atencionId ? "Atenciones · Borrador" : "Atenciones · Nuevo registro"}
        title={editando ? "Editar atención en campo" : "Registrar atención en campo"}
        description="Completa los datos de la labor realizada. Los campos con * son obligatorios."
        actions={
          <>
            {!editando && (
              <Button variant="secondary" form="form-atencion" name="accion" value="borrador" type="submit" disabled={enviando}>
                Guardar borrador
              </Button>
            )}
            <Button icon={Check} form="form-atencion" type="submit" disabled={enviando}>
              {enviando ? "Guardando…" : "Guardar atención"}
            </Button>
          </>
        }
      />

      <div className="hidden md:block">
        <Stepper steps={pasos} current={0} />
      </div>

      {(error || aviso) && (
        <p
          role={error ? "alert" : "status"}
          className={error ? "text-small-medium text-status-danger" : "text-small-medium text-accent-leaf-strong"}
        >
          {error ?? aviso}
        </p>
      )}

      <div className="flex w-full flex-col items-start gap-5 xl:flex-row">
        <Card className="w-full min-w-0 gap-[22px] xl:flex-1">
          <CardHeader
            title="Información general"
            description="Código asignado automáticamente"
            action={<Badge tone="brand">{codigo}</Badge>}
          />

          <form id="form-atencion" onSubmit={handleSubmit} className="flex w-full flex-col gap-[22px]">
            <div className="flex w-full flex-col gap-4 sm:flex-row">
              <Field
                type="date"
                label="Fecha *"
                required
                max={hoy}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                error={Boolean(campos.fecha)}
                helper={campos.fecha}
              />
              <Field
                type="select"
                label="Hora de inicio *"
                required
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                error={Boolean(campos.hora)}
                helper={campos.hora}
              >
                {!horasInicio.some((h) => h.valor === hora) && <option value={hora}>{hora}</option>}
                {horasInicio.map((h) => (
                  <option key={h.valor} value={h.valor}>
                    {h.etiqueta}
                  </option>
                ))}
              </Field>
            </div>

            <div className="flex w-full flex-col gap-2">
              <p id="tipo-atencion" className="text-small-medium text-text-primary">
                Tipo de atención *
              </p>
              <div role="radiogroup" aria-labelledby="tipo-atencion" className="flex w-full flex-wrap gap-2.5">
                {catalogos.tipos.map((t) => (
                  <ChoiceChip
                    key={t.id}
                    label={t.nombre}
                    icon={tipoIcons[t.icono] ?? Ellipsis}
                    selected={t.id === tipoId}
                    onSelect={() => setTipoId(t.id)}
                  />
                ))}
              </div>
              {campos.tipo && <p className="text-caption text-status-danger">{campos.tipo}</p>}
            </div>

            <div className="flex w-full flex-col gap-4 sm:flex-row">
              <Field type="select" label="Sector *" required value={sector} onChange={(e) => handleSectorChange(e.target.value)}>
                {catalogos.sectores.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Field>
              <Field
                type="select"
                label="Lote / Cultivo *"
                required
                value={loteId}
                onChange={(e) => setLoteId(e.target.value)}
                error={Boolean(campos.lote)}
                helper={campos.lote}
              >
                {lotesDelSector.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nombre} · {l.cultivo}
                  </option>
                ))}
              </Field>
            </div>

            <div className="flex w-full flex-col gap-4 sm:flex-row">
              <Field
                type="select"
                label="Responsable *"
                required
                value={responsableId}
                onChange={(e) => setResponsableId(e.target.value)}
                error={Boolean(campos.responsable)}
                helper={campos.responsable}
              >
                {catalogos.responsables.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre} · {r.cargo}
                  </option>
                ))}
              </Field>
              <Field
                label="Área trabajada (ha)"
                inputType="number"
                inputMode="decimal"
                min={0}
                step={0.1}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                error={Boolean(campos.area)}
                helper={campos.area}
              />
            </div>

            <TextareaField
              label="Descripción del trabajo realizado *"
              required
              maxLength={DESCRIPCION_MAX}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              error={Boolean(campos.descripcion)}
              helper={campos.descripcion}
            />

            <EvidenceUpload value={evidencias} onChange={setEvidencias} error={campos.evidencias} disabled={enviando} />
          </form>
        </Card>

        <aside className="flex w-full shrink-0 flex-col gap-5 xl:w-[360px]">
          <Card className="w-full gap-3.5">
            <CardHeader title="Resumen de la atención" description="Se actualiza mientras completas el formulario" />
            <SummaryList
              items={[
                { label: "Fundo", value: catalogos.fundo },
                { label: "Tipo", value: tipoNombre },
                { label: "Ubicación", value: lote ? `${sector} · ${lote.nombre}` : sector },
                { label: "Cultivo", value: lote?.cultivo ?? "—" },
                { label: "Responsable", value: responsable?.nombre ?? "—" },
                { label: "Fecha y hora", value: `${formatFecha(fecha)} · ${hora}` },
              ]}
            />
          </Card>

          <Card className="w-full gap-3.5">
            <CardHeader
              title="Trabajadores asignados"
              description={`${trabajadores.length} ${trabajadores.length === 1 ? "operario" : "operarios"} en esta labor`}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-expanded={editandoTrabajadores}
                  onClick={() => setEditandoTrabajadores((v) => !v)}
                >
                  {editandoTrabajadores ? "Listo" : "Editar"}
                </Button>
              }
            />
            {nombresTrabajadores.length > 0 && <AvatarGroup names={nombresTrabajadores} />}
            <p className="text-caption text-text-muted">{listaTrabajadores(nombresTrabajadores)}</p>
            {editandoTrabajadores && (
              <ul className="flex max-h-60 w-full flex-col gap-1 overflow-y-auto border-t border-border-default pt-3">
                {catalogos.trabajadores.map((t) => {
                  const marcado = trabajadores.includes(t.id);
                  return (
                    <li key={t.id}>
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1.5">
                        <input
                          type="checkbox"
                          checked={marcado}
                          onChange={() => alternarTrabajador(t.id)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className={
                            marcado
                              ? "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] bg-brand-primary peer-focus-visible:shadow-focus"
                              : "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-border-strong bg-bg-surface peer-focus-visible:shadow-focus"
                          }
                        >
                          {marcado && <Check size={12} className="text-text-on-brand" />}
                        </span>
                        <span className="text-small-regular text-text-primary">{t.nombre}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Callout
            tone="leaf"
            icon={Leaf}
            title="Siguiente paso: insumos"
            description="Al guardar, podrás registrar los insumos usados y quedarán vinculados a esta atención."
          />
          <Callout
            icon={WifiOff}
            title="¿Sin señal en campo?"
            description="El registro se guarda en el dispositivo y se sincroniza al recuperar la conexión."
          />
        </aside>
      </div>
    </>
  );
}
