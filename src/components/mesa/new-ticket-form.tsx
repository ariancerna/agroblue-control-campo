"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, LifeBuoy, X } from "lucide-react";
import { confirmarAdjunto, nuevoTicket } from "@/app/(app)/mesa-de-ayuda/actions";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import type { CategoriaTicket, Prioridad, TipoTicket } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { MAX_BYTES, MAX_MB, TIPOS_FOTO } from "@/lib/evidencias";
import { subirArchivo } from "@/lib/supabase/subir";
import { CATEGORIA_TICKET, PRIORIDAD_INFO, TIPO_TICKET, codigoEnRuta } from "@/lib/tickets";

const PRIORIDADES: Prioridad[] = ["BAJA", "MEDIA", "ALTA"];
const seleccionada: Record<Prioridad, string> = {
  BAJA: "border-[1.5px] border-text-muted bg-bg-canvas text-text-primary",
  MEDIA: "border-[1.5px] border-status-warning bg-status-warning-soft text-status-warning",
  ALTA: "border-[1.5px] border-status-danger bg-status-danger-soft text-status-danger",
};

export function NewTicketForm() {
  const router = useRouter();
  const [tipo, setTipo] = useState<TipoTicket>("INCIDENCIA");
  const [categoria, setCategoria] = useState<CategoriaTicket>("SINCRONIZACION");
  const [prioridad, setPrioridad] = useState<Prioridad>("MEDIA");
  const [asunto, setAsunto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, startTransition] = useTransition();
  const archivoRef = useRef<HTMLInputElement>(null);

  const elegirArchivo = (f: File | undefined) => {
    if (!f) return;
    if (!TIPOS_FOTO.includes(f.type)) return setError("La captura debe ser una imagen JPG o PNG.");
    if (f.size > MAX_BYTES) return setError(`La captura no debe superar ${MAX_MB} MB.`);
    setError(null);
    setArchivo(f);
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (asunto.trim().length < 5) return setError("Escribe un asunto de al menos 5 caracteres.");
    setError(null);
    startTransition(async () => {
      const r = await nuevoTicket({
        tipo,
        categoria,
        prioridad,
        asunto,
        descripcion,
        adjunto: archivo ? { nombre: archivo.name, tipo: archivo.type, tamano: archivo.size } : undefined,
      });
      if (!r.ok || !r.codigo) return setError(r.error ?? "No se pudo enviar el ticket. Intenta de nuevo.");
      if (archivo && r.subida && r.comentarioId && (await subirArchivo(r.subida, archivo))) {
        await confirmarAdjunto(r.comentarioId, r.subida.path);
      }
      toast.success(`Ticket ${r.codigo} registrado`, "Soporte TI fue notificado.");
      router.push(`/mesa-de-ayuda/${codigoEnRuta(r.codigo)}`);
    });
  };

  return (
    <form
      id="nuevo-ticket"
      onSubmit={enviar}
      className="flex w-full scroll-mt-6 flex-col items-start gap-4 rounded-lg border border-border-default bg-bg-surface p-6"
      aria-busy={enviando}
    >
      <div className="flex w-full items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-h3 text-text-primary">Reportar un problema</h2>
          <p className="text-caption text-text-muted">Respuesta según prioridad</p>
        </div>
        <LifeBuoy size={20} className="shrink-0 text-brand-primary" aria-hidden />
      </div>

      <div role="radiogroup" aria-label="Tipo de ticket" className="flex w-full items-start gap-1 rounded-md bg-bg-canvas p-1">
        {(["INCIDENCIA", "SOLICITUD"] as TipoTicket[]).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={tipo === t}
            onClick={() => setTipo(t)}
            className={cn(
              "flex min-w-0 flex-1 cursor-pointer justify-center rounded-[8px] px-3 py-[7px] text-small-medium outline-none focus-visible:shadow-focus",
              tipo === t ? "bg-bg-surface text-text-primary shadow-xs" : "text-text-muted",
            )}
          >
            {TIPO_TICKET[t]}
          </button>
        ))}
      </div>

      <Field
        type="select"
        label="Categoría *"
        className="w-full"
        value={categoria}
        onChange={(e) => setCategoria(e.target.value as CategoriaTicket)}
      >
        {(Object.keys(CATEGORIA_TICKET) as CategoriaTicket[]).map((c) => (
          <option key={c} value={c}>
            {CATEGORIA_TICKET[c].nombre}
          </option>
        ))}
      </Field>

      <div className="flex w-full flex-col gap-1.5">
        <span id="prioridad-ticket" className="text-small-medium text-text-primary">
          Prioridad *
        </span>
        <div role="radiogroup" aria-labelledby="prioridad-ticket" className="flex w-full items-start gap-2">
          {PRIORIDADES.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={prioridad === p}
              onClick={() => setPrioridad(p)}
              className={cn(
                "flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-small-medium outline-none focus-visible:shadow-focus",
                prioridad === p ? seleccionada[p] : "border border-border-default text-text-secondary",
              )}
            >
              <span className={cn("size-2 shrink-0 rounded-full", PRIORIDAD_INFO[p].punto)} aria-hidden />
              {PRIORIDAD_INFO[p].nombre}
            </button>
          ))}
        </div>
      </div>

      <Field
        label="Asunto *"
        className="w-full"
        value={asunto}
        maxLength={120}
        required
        placeholder="Resume el problema en una línea"
        onChange={(e) => setAsunto(e.target.value)}
      />

      <div className="flex w-full flex-col gap-1.5">
        <label htmlFor="descripcion-ticket" className="text-small-medium text-text-primary">
          Descripción
        </label>
        <div className="flex w-full rounded-md border border-border-default px-3.5 py-3 focus-within:border-brand-primary focus-within:shadow-focus">
          <textarea
            id="descripcion-ticket"
            rows={3}
            value={descripcion}
            maxLength={2000}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="¿Qué ocurrió, desde cuándo y en qué equipo?"
            className="w-full resize-none bg-transparent text-small-regular text-text-primary outline-none placeholder:text-text-muted"
          />
        </div>
      </div>

      <input
        ref={archivoRef}
        type="file"
        accept={TIPOS_FOTO.join(",")}
        className="hidden"
        onChange={(e) => {
          elegirArchivo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {archivo ? (
        <div className="flex max-w-full items-center gap-2 text-small-medium text-brand-primary">
          <Camera size={16} className="shrink-0" aria-hidden />
          <span className="truncate">{archivo.name}</span>
          <button
            type="button"
            onClick={() => setArchivo(null)}
            aria-label="Quitar captura"
            className="shrink-0 cursor-pointer rounded-[4px] text-text-muted outline-none focus-visible:shadow-focus"
          >
            <X size={14} aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => archivoRef.current?.click()}
          className="flex cursor-pointer items-center gap-2 rounded-[4px] text-small-medium text-brand-primary outline-none focus-visible:shadow-focus"
        >
          <Camera size={16} aria-hidden />
          Adjuntar captura de pantalla
        </button>
      )}

      {error && (
        <p role="alert" className="text-caption text-status-danger">
          {error}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar ticket"}
      </Button>
    </form>
  );
}
