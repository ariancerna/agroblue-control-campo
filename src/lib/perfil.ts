/** Reglas de la foto de perfil y de la contraseña (las mismas en el navegador y en el servidor). */

/** Lado del cuadrado al que se reduce la foto en el navegador antes de subirla. */
export const LADO_FOTO = 320;
/** Tamaño máximo aceptado por el servidor (la foto ya reducida pesa mucho menos). */
export const MAX_BYTES_FOTO = 1024 * 1024;
/** Formatos que se pueden elegir; siempre se sube como JPG. */
export const TIPOS_FOTO_PERFIL = ["image/jpeg", "image/png", "image/webp"];

/**
 * Dirección de la foto de un usuario, o null si no tiene. El nombre del archivo forma parte
 * de la dirección: al cambiar la foto cambia también, y el navegador no muestra la anterior.
 */
export function urlFotoPerfil(usuario: { id: string; fotoPath: string | null }): string | null {
  if (!usuario.fotoPath) return null;
  const version = usuario.fotoPath.split("/").pop() ?? "";
  return `/perfil/foto/${usuario.id}?v=${encodeURIComponent(version)}`;
}

/** Problema de la contraseña nueva, o null si cumple las reglas. */
export function problemaDeContrasena(nueva: string, minimo: number): string | null {
  if (nueva.length < minimo) return `Usa al menos ${minimo} caracteres.`;
  if (!/[a-zA-Z]/.test(nueva) || !/\d/.test(nueva)) return "Combina letras y números.";
  return null;
}
