"use client";

import { createSupabaseBrowserClient } from "./browser";

const BUCKET = "evidencias";

/** Sube un archivo a una URL firmada que entregó el servidor. Devuelve si se subió. */
export async function subirArchivo(subida: { path: string; token: string }, archivo: File): Promise<boolean> {
  const { error } = await createSupabaseBrowserClient()
    .storage.from(BUCKET)
    .uploadToSignedUrl(subida.path, subida.token, archivo, { contentType: archivo.type });
  return !error;
}
