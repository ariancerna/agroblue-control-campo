"use client";

export type MensajeServiceWorker =
  | { tipo: "precachear"; urls: string[] }
  | { tipo: "usuario"; id: string }
  | { tipo: "limpiar" };

const disponible = () => typeof navigator !== "undefined" && "serviceWorker" in navigator;

/** Registra el service worker que permite abrir la app sin conexión (solo en producción). */
export function registrarServiceWorker() {
  if (!disponible() || process.env.NODE_ENV !== "production") return;
  navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
    // Sin service worker la app sigue funcionando con conexión.
  });
}

/** Envía una instrucción al service worker activo (si lo hay). */
export function avisarAlServiceWorker(mensaje: MensajeServiceWorker) {
  if (!disponible()) return;
  navigator.serviceWorker.ready.then((registro) => registro.active?.postMessage(mensaje)).catch(() => {});
}

const CLAVE_PRECARGA = "agroblue-precarga";
const CADA_PRECARGA_MS = 30 * 60_000;

/**
 * Guarda en el equipo las pantallas que se usan en campo, para abrirlas sin señal.
 * Se repite como máximo cada 30 minutos para no recargar el servidor en cada visita.
 */
export function precargarPantallas(usuarioId: string, urls: string[]) {
  if (!disponible() || !navigator.onLine) return;
  try {
    const clave = `${usuarioId}:${urls.join(",")}`;
    const anterior = JSON.parse(localStorage.getItem(CLAVE_PRECARGA) ?? "null") as { clave: string; at: number } | null;
    if (anterior && anterior.clave === clave && Date.now() - anterior.at < CADA_PRECARGA_MS) return;
    localStorage.setItem(CLAVE_PRECARGA, JSON.stringify({ clave, at: Date.now() }));
  } catch {
    // Sin localStorage (modo privado estricto): se precarga igual.
  }
  avisarAlServiceWorker({ tipo: "precachear", urls });
}

/** Borra las pantallas guardadas (al cerrar sesión o al volver al login). */
export function olvidarPantallas() {
  try {
    localStorage.removeItem(CLAVE_PRECARGA);
  } catch {}
  avisarAlServiceWorker({ tipo: "limpiar" });
}
