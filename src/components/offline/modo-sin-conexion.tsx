"use client";

import { useEffect } from "react";
import { avisarAlServiceWorker, precargarPantallas } from "@/lib/offline/service-worker";

/**
 * Prepara el equipo para trabajar sin señal: avisa al service worker quién usa la app
 * y guarda las pantallas de campo (inicio y registro de atenciones).
 */
export function ModoSinConexion({ usuarioId, puedeRegistrar }: { usuarioId: string; puedeRegistrar: boolean }) {
  useEffect(() => {
    avisarAlServiceWorker({ tipo: "usuario", id: usuarioId });
    const pantallas = puedeRegistrar ? ["/panel", "/atenciones/nueva"] : ["/panel"];
    const precargar = () => precargarPantallas(usuarioId, pantallas);
    precargar();
    window.addEventListener("online", precargar);
    return () => window.removeEventListener("online", precargar);
  }, [usuarioId, puedeRegistrar]);

  return null;
}
