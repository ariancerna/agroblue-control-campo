import type { CookieOptions } from "@supabase/ssr";

/** Cookie propia que guarda la opción "Recordar este equipo" del inicio de sesión. */
export const COOKIE_RECORDAR = "ab_recordar";

/**
 * Si el usuario no marcó "Recordar este equipo", las cookies de sesión se guardan
 * sin fecha de expiración: el navegador las borra al cerrarse.
 */
export function opcionesDeSesion(options: CookieOptions, recordar: boolean): CookieOptions {
  if (recordar) return options;
  const resto = { ...options };
  delete resto.maxAge;
  delete resto.expires;
  return resto;
}
