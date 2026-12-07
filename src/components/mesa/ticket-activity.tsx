"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Lock, MessageCircle, Paperclip, X } from "lucide-react";
import { confirmarAdjunto, responderTicket } from "@/app/(app)/mesa-de-ayuda/actions";
import { toast } from "@/components/ui/toast";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ComentarioTicket } from "@/lib/data/tickets";
import { cn } from "@/lib/cn";
import { MAX_BYTES, MAX_MB, TIPOS_FOTO } from "@/lib/evidencias";
import { subirArchivo } from "@/lib/supabase/subir";

type TicketActivityProps = {
  ticketId: string;
  comentarios: ComentarioTicket[];
  puedeComentar: boolean;
  agente: boolean;
  destinatario: string;
};

function fondo(c: ComentarioTicket) {
  if (c.tipo === "SISTEMA") return "bg-bg-subtle";
  if (c.tipo === "INTERNO") return "bg-status-warning-soft";
  return c.esSolicitante ? "bg-bg-canvas" : "bg-brand-primary-soft";
}

export function TicketActivity({ ticketId, comentarios, puedeComentar, agente, destinatario }: TicketActivityProps) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [interno, setInterno] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, startTransition] = useTransition();
  const archivoRef = useRef<HTMLInputElement>(null);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim() && !archivo) return setError("Escribe una respuesta.");
    setError(null);
    startTransition(async () => {
      const r = await responderTicket(ticketId, {
        contenido: texto,
        interno,
        adjunto: archivo ? { nombre: archivo.name, tipo: archivo.type, tamano: archivo.size } : undefined,
      });
      if (!r.ok) return setError(r.error ?? "No se pudo enviar la respuesta.");
      if (archivo && r.subida && r.comentarioId && (await subirArchivo(r.subida, archivo))) {
        await confirmarAdjunto(r.comentarioId, r.subida.path);
      }
      toast.success(interno ? "Nota interna agregada" : "Respuesta enviada");
      setTexto("");
      setArchivo(null);
      setInterno(false);
      router.refresh();
    });
  };

  return (
    <section className="flex w-full min-w-0 flex-col items-start gap-5 rounded-lg border border-border-default bg-bg-surface p-6 xl:flex-1">
      <div className="flex w-full flex-col gap-0.5">
        <h2 className="text-h3 text-text-primary">Actividad del ticket</h2>
        <p className="text-caption text-text-muted">Comunicación entre el usuario y Soporte TI</p>
      </div>

      <ol className="flex w-full flex-col gap-5">
        {comentarios.map((c) => (
          <li key={c.id} className="flex w-full items-start gap-3">
            {c.tipo === "SISTEMA" ? (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-bg-canvas text-small-medium text-brand-primary" aria-hidden>
                TI
              </span>
            ) : (
              <Avatar name={c.autor} size="md" src={c.autorFoto} />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex w-full flex-wrap items-center gap-x-2">
                <span className="text-small-medium text-text-primary">{c.autor}</span>
                <span className="text-caption text-text-muted">{c.cargo}</span>
                <span className="h-px min-w-px flex-1" aria-hidden />
                {c.tipo === "INTERNO" && (
                  <Badge tone="warning" showDot={false}>
                    Nota interna
                  </Badge>
                )}
                <span className="text-caption text-text-muted">{c.hora}</span>
              </div>
              <div className={cn("flex w-full flex-col gap-2 rounded-[12px] px-3.5 py-3", fondo(c))}>
                <p className="whitespace-pre-line text-small-regular text-text-primary">{c.contenido}</p>
                {c.adjunto && (
                  <a
                    href={c.adjunto.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex max-w-full items-center gap-1.5 self-start rounded-[4px] text-caption text-brand-primary outline-none focus-visible:shadow-focus"
                  >
                    <Paperclip size={14} className="shrink-0" aria-hidden />
                    <span className="truncate">{c.adjunto.nombre}</span>
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      {puedeComentar && (
        <form
          onSubmit={enviar}
          className={cn(
            "flex w-full flex-col gap-2.5 rounded-[12px] border px-3.5 py-3 focus-within:shadow-focus",
            interno ? "border-status-warning" : "border-border-strong focus-within:border-brand-primary",
          )}
        >
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={2000}
            rows={1}
            aria-label="Respuesta"
            placeholder={interno ? "Escribe una nota interna para Soporte TI…" : `Escribe una respuesta para ${destinatario}…`}
            className="max-h-40 min-h-5 w-full resize-none bg-transparent text-small-regular text-text-primary outline-none field-sizing-content placeholder:text-text-muted"
          />
          {archivo && (
            <span className="flex max-w-full items-center gap-1.5 self-start text-caption text-brand-primary">
              <Paperclip size={14} className="shrink-0" aria-hidden />
              <span className="truncate">{archivo.name}</span>
              <button type="button" onClick={() => setArchivo(null)} aria-label="Quitar captura" className="cursor-pointer text-text-muted">
                <X size={14} aria-hidden />
              </button>
            </span>
          )}
          <div className="flex w-full items-center gap-3">
            <input
              ref={archivoRef}
              type="file"
              accept={TIPOS_FOTO.join(",")}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (!TIPOS_FOTO.includes(f.type)) return setError("La captura debe ser una imagen JPG o PNG.");
                if (f.size > MAX_BYTES) return setError(`La captura no debe superar ${MAX_MB} MB.`);
                setError(null);
                setArchivo(f);
              }}
            />
            <button
              type="button"
              onClick={() => archivoRef.current?.click()}
              aria-label="Adjuntar captura"
              className="cursor-pointer rounded-[4px] text-text-muted outline-none focus-visible:shadow-focus"
            >
              <Camera size={18} aria-hidden />
            </button>
            {agente && (
              <button
                type="button"
                role="switch"
                aria-checked={interno}
                onClick={() => setInterno((v) => !v)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-[4px] outline-none focus-visible:shadow-focus",
                  interno ? "text-status-warning" : "text-text-muted",
                )}
              >
                <Lock size={18} aria-hidden />
                <span className="text-caption">Nota interna</span>
              </button>
            )}
            <span className="h-px min-w-px flex-1" aria-hidden />
            <Button type="submit" size="sm" icon={MessageCircle} disabled={enviando}>
              {enviando ? "Enviando…" : "Responder"}
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-caption text-status-danger">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
