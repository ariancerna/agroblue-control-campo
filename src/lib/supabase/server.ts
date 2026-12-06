import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { COOKIE_RECORDAR, opcionesDeSesion } from "./cookies";

/** Cliente de Supabase ligado a las cookies de la petición actual (sesión del usuario). */
export async function createSupabaseServerClient(opciones?: { recordar?: boolean }) {
  const cookieStore = await cookies();
  const recordar = opciones?.recordar ?? cookieStore.get(COOKIE_RECORDAR)?.value !== "0";

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, opcionesDeSesion(options, recordar));
            }
          } catch {
            // Desde un Server Component no se pueden escribir cookies;
            // el proxy se encarga de refrescar la sesión.
          }
        },
      },
    },
  );
}
