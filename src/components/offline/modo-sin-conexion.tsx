"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { useEnviosPendientes } from "@/lib/offline/cola";
import { avisarAlServiceWorker, precargarPantallas } from "@/lib/offline/service-worker";
import { sincronizarPendientes } from "@/lib/offline/sincronizar";

const CADA_REINTENTO_MS = 30_000;

/**
 * Prepara el equipo para trabajar sin señal y envía lo que quedó guardado en él:
 * - avisa al service worker quién usa la app y guarda las pantallas de campo;
 * - sincroniza los registros pendientes al abrir la app, al recuperar la señal,
 *   al volver a la pestaña y, mientras haya pendientes, cada 30 segundos.
 */
export function ModoSinConexion({ usuarioId, puedeRegistrar }: { usuarioId: string; puedeRegistrar: boolean }) {
  const router = useRouter();
  const hayPendientes = useEnviosPendientes(usuarioId).some((e) => e.estado !== "error");

  useEffect(() => {
    avisarAlServiceWorker({ tipo: "usuario", id: usuarioId });
    const pantallas = puedeRegistrar ? ["/panel", "/atenciones/nueva"] : ["/panel"];
    const precargar = () => precargarPantallas(usuarioId, pantallas);
    precargar();
    window.addEventListener("online", precargar);
    return () => window.removeEventListener("online", precargar);
  }, [usuarioId, puedeRegistrar]);

  useEffect(() => {
    if (!hayPendientes) return;
    let activo = true;

    const sincronizar = async () => {
      if (!navigator.onLine) return;
      const r = await sincronizarPendientes(usuarioId).catch(() => null);
      if (!activo || !r) return;
      if (r.enviados) {
        toast.success(
          r.enviados === 1 ? "1 registro sincronizado" : `${r.enviados} registros sincronizados`,
          "Lo que guardaste sin señal ya está en el sistema.",
        );
        router.refresh();
      }
      if (r.nuevosErrores) {
        toast.error("Hay registros por revisar", "Míralos en el aviso de sincronización del inicio.");
      }
    };
    const alVolver = () => {
      if (document.visibilityState === "visible") void sincronizar();
    };

    void sincronizar();
    window.addEventListener("online", sincronizar);
    document.addEventListener("visibilitychange", alVolver);
    const intervalo = setInterval(sincronizar, CADA_REINTENTO_MS);
    return () => {
      activo = false;
      window.removeEventListener("online", sincronizar);
      document.removeEventListener("visibilitychange", alVolver);
      clearInterval(intervalo);
    };
  }, [hayPendientes, usuarioId, router]);

  return null;
}
