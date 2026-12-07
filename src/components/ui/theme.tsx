"use client";

import { useEffect, useSyncExternalStore } from "react";
import { CLAVE_TEMA, type Tema } from "@/lib/tema";

const CONSULTA_OSCURO = "(prefers-color-scheme: dark)";
const oyentes = new Set<() => void>();

function leerTema(): Tema {
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA);
    return guardado === "claro" || guardado === "oscuro" ? guardado : "sistema";
  } catch {
    return "sistema";
  }
}

function aplicarTema(tema: Tema) {
  const oscuro = tema === "oscuro" || (tema === "sistema" && matchMedia(CONSULTA_OSCURO).matches);
  document.documentElement.dataset.tema = oscuro ? "oscuro" : "claro";
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

function avisar() {
  for (const oyente of oyentes) oyente();
}

/** Cambia la preferencia de tema de este equipo. */
export function elegirTema(tema: Tema) {
  try {
    if (tema === "sistema") localStorage.removeItem(CLAVE_TEMA);
    else localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    // Sin almacenamiento (modo privado estricto): el cambio dura hasta recargar.
  }
  aplicarTema(tema);
  avisar();
}

/** Preferencia actual. En el servidor siempre es "sistema". */
export function useTema(): Tema {
  return useSyncExternalStore(suscribir, leerTema, () => "sistema");
}

/**
 * Mantiene el tema al día cuando cambia la configuración del dispositivo o se elige otro tema
 * en otra pestaña. Se monta una vez en el layout raíz.
 */
export function ThemeSync() {
  useEffect(() => {
    const consulta = matchMedia(CONSULTA_OSCURO);
    const alCambiarSistema = () => {
      if (leerTema() === "sistema") aplicarTema("sistema");
    };
    const alCambiarOtraPestana = (e: StorageEvent) => {
      if (e.key !== CLAVE_TEMA && e.key !== null) return;
      aplicarTema(leerTema());
      avisar();
    };
    consulta.addEventListener("change", alCambiarSistema);
    window.addEventListener("storage", alCambiarOtraPestana);
    return () => {
      consulta.removeEventListener("change", alCambiarSistema);
      window.removeEventListener("storage", alCambiarOtraPestana);
    };
  }, []);
  return null;
}
