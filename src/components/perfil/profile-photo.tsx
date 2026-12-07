"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2 } from "lucide-react";
import { quitarFotoPerfil, subirFotoPerfil } from "@/app/(app)/perfil/actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { LADO_FOTO, TIPOS_FOTO_PERFIL } from "@/lib/perfil";

/** Recorta la imagen al cuadrado central y la reduce a LADO_FOTO px en JPG. */
async function prepararFoto(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo);
  const lado = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement("canvas");
  lienzo.width = LADO_FOTO;
  lienzo.height = LADO_FOTO;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("Sin lienzo");
  ctx.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
  imagen.close();
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error("Sin imagen"))), "image/jpeg", 0.86),
  );
}

export function ProfilePhoto({ nombre, fotoUrl }: { nombre: string; fotoUrl: string | null }) {
  const router = useRouter();
  const entrada = useRef<HTMLInputElement>(null);
  const [guardando, iniciar] = useTransition();

  function alElegir(archivo: File | undefined) {
    if (entrada.current) entrada.current.value = "";
    if (!archivo) return;
    if (!TIPOS_FOTO_PERFIL.includes(archivo.type)) {
      toast.error("Formato no admitido", "Elige una imagen JPG, PNG o WebP.");
      return;
    }
    iniciar(async () => {
      let foto: Blob;
      try {
        foto = await prepararFoto(archivo);
      } catch {
        toast.error("No se pudo leer la imagen", "Prueba con otra foto.");
        return;
      }
      const datos = new FormData();
      datos.set("foto", foto, "perfil.jpg");
      const r = await subirFotoPerfil(datos);
      if (!r.ok) return void toast.error("No se guardó la foto", r.error);
      toast.success("Foto actualizada");
      router.refresh();
    });
  }

  function quitar() {
    iniciar(async () => {
      const r = await quitarFotoPerfil();
      if (!r.ok) return void toast.error("No se quitó la foto", r.error);
      toast.success("Foto quitada", "Se mostrarán tus iniciales.");
      router.refresh();
    });
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-4">
      <Avatar name={nombre} size="xl" src={fotoUrl} className={guardando ? "animate-skeleton" : undefined} />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={Camera} disabled={guardando} onClick={() => entrada.current?.click()}>
            {fotoUrl ? "Cambiar foto" : "Subir foto"}
          </Button>
          {fotoUrl && (
            <Button variant="ghost" size="sm" icon={Trash2} disabled={guardando} onClick={quitar}>
              Quitar
            </Button>
          )}
        </div>
        <p className="text-caption text-text-muted">JPG, PNG o WebP. Se recorta en cuadrado.</p>
      </div>
      <input
        ref={entrada}
        type="file"
        accept={TIPOS_FOTO_PERFIL.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => alElegir(e.target.files?.[0])}
      />
    </div>
  );
}
