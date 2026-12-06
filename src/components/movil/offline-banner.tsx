"use client";

import { useSyncExternalStore } from "react";
import { RefreshCw, WifiOff } from "lucide-react";

function suscribir(aviso: () => void) {
  window.addEventListener("online", aviso);
  window.addEventListener("offline", aviso);
  return () => {
    window.removeEventListener("online", aviso);
    window.removeEventListener("offline", aviso);
  };
}

/** Estado de la conexión del equipo (en el servidor se asume conectado). */
export function useEnLinea() {
  return useSyncExternalStore(
    suscribir,
    () => navigator.onLine,
    () => true,
  );
}

/** Aviso del encabezado móvil cuando el equipo pierde la señal. */
export function OfflineBanner({ pendientes }: { pendientes: number }) {
  const enLinea = useEnLinea();
  if (enLinea) return null;

  return (
    <div className="px-6">
      <div role="status" className="flex items-center gap-2.5 rounded-[12px] border border-status-warning/40 bg-status-warning/18 px-3.5 py-2.5">
        <WifiOff size={18} className="shrink-0 text-status-warning-soft" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-small-medium text-text-on-brand">Sin conexión</span>
          <span className="truncate text-caption text-sidebar-text">
            {pendientes === 1 ? "1 registro guardado en el equipo" : `${pendientes} registros guardados en el equipo`}
          </span>
        </div>
        <RefreshCw size={18} className="shrink-0 text-text-on-brand" aria-hidden />
      </div>
    </div>
  );
}
