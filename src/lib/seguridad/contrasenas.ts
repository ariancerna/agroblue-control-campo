import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Comprueba si la contraseña es la de la cuenta, con un cliente aparte que no toca la sesión
 * abierta en el navegador.
 */
export async function contrasenaCorrecta(email: string, password: string): Promise<boolean> {
  const verificador = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await verificador.auth.signInWithPassword({ email, password });
  return !error;
}

/** Marca en la cuenta de acceso (app_metadata: solo la escribe el servidor) que obliga a cambiar la contraseña. */
export const MARCA_CAMBIO_CONTRASENA = "debe_cambiar_contrasena";
