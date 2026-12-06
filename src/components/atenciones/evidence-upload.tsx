"use client";

import { useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import { Camera, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { MAX_BYTES, MAX_FOTOS, MAX_MB, TIPOS_FOTO } from "@/lib/evidencias";

/** Foto ya guardada (src firmado) o nueva (con su archivo, aún sin subir). */
export type Evidencia = { nombre: string; src: string; file?: File };

type EvidenceUploadProps = {
  value: Evidencia[];
  onChange: (value: Evidencia[]) => void;
  error?: string;
  disabled?: boolean;
};

export function EvidenceUpload({ value, onChange, error: errorExterno, disabled }: EvidenceUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addFiles(files: FileList | null) {
    if (!files || disabled) return;
    const valid = Array.from(files).filter((file) => TIPOS_FOTO.includes(file.type) && file.size <= MAX_BYTES);
    const space = MAX_FOTOS - value.length;
    if (valid.length < files.length) setError(`Solo JPG o PNG de hasta ${MAX_MB} MB.`);
    else if (valid.length > space) setError(`Puedes adjuntar hasta ${MAX_FOTOS} fotos.`);
    else setError(null);

    const nuevas = valid.slice(0, Math.max(space, 0)).map((file) => ({
      nombre: file.name,
      src: URL.createObjectURL(file),
      file,
    }));
    if (nuevas.length) onChange([...value, ...nuevas]);
  }

  function quitar(foto: Evidencia) {
    URL.revokeObjectURL(foto.src);
    onChange(value.filter((f) => f !== foto));
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  const mensaje = error ?? errorExterno;

  return (
    <div className="flex w-full flex-col items-start gap-1.5">
      <p className="text-small-medium text-text-primary">Evidencia fotográfica (opcional)</p>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex w-full flex-wrap items-center gap-3.5 rounded-[12px] border-[1.5px] border-dashed bg-bg-subtle px-5 py-[18px] sm:flex-nowrap",
          dragging ? "border-brand-primary" : "border-border-strong",
        )}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-brand-primary-soft text-brand-primary">
          <Camera size={20} aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-small-medium text-text-primary">Toma una foto o arrastra imágenes aquí</p>
          <p className="text-caption text-text-muted">
            JPG o PNG · máx. {MAX_MB} MB · hasta {MAX_FOTOS} fotos
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled || value.length >= MAX_FOTOS}
          onClick={() => inputRef.current?.click()}
        >
          Subir archivo
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={TIPOS_FOTO.join(",")}
          capture="environment"
          multiple
          hidden
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {mensaje && <p className="text-caption text-status-danger">{mensaje}</p>}

      {value.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          {value.map((foto) => (
            <div key={foto.src} className="group relative h-20 w-28 shrink-0 overflow-hidden rounded-md">
              <Image src={foto.src} alt={foto.nombre} fill sizes="112px" className="object-cover" unoptimized />
              {foto.file && !disabled ? (
                <button
                  type="button"
                  onClick={() => quitar(foto)}
                  aria-label={`Quitar ${foto.nombre}`}
                  className="absolute top-1.5 left-[86px] flex size-5 cursor-pointer items-center justify-center rounded-full bg-accent-leaf text-text-on-brand outline-none focus-visible:shadow-focus"
                >
                  <Check size={12} className="group-hover:hidden group-focus-within:hidden" aria-hidden />
                  <X size={12} className="hidden group-hover:block group-focus-within:block" aria-hidden />
                </button>
              ) : (
                <span className="absolute top-1.5 left-[86px] flex size-5 items-center justify-center rounded-full bg-accent-leaf text-text-on-brand">
                  <Check size={12} aria-hidden />
                </span>
              )}
            </div>
          ))}
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-small-medium text-text-primary">
              {value.length} {value.length === 1 ? "foto adjunta" : "fotos adjuntas"}
            </p>
            <p className="text-caption text-text-muted">{value.map((foto) => foto.nombre).join(" · ")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
