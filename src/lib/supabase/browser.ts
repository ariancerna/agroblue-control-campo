"use client";

import { createBrowserClient } from "@supabase/ssr";

let cliente: ReturnType<typeof createBrowserClient> | undefined;

/** Cliente público del navegador (clave publicable). Solo se usa para subir a URL firmadas. */
export function createSupabaseBrowserClient() {
  cliente ??= createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
  return cliente;
}
