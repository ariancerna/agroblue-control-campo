"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { ClipboardList, RefreshCw, RotateCcw, Trash2, TriangleAlert, WifiOff } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { useEnviosPendientes, type EnvioPendiente } from "@/lib/offline/cola";
import { descartarEnvio, reintentarEnvio, sincronizarPendientes } from "@/lib/offline/sincronizar";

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

const registros = (n: number) => (n === 1 ? "1 registro" : `${n} registros`);

/**
 * Aviso del encabezado móvil: sin señal, o con registros guardados en el equipo que aún no se envían.
 * Al tocarlo se ve la lista de pendientes.
 */
export function OfflineBanner({ usuarioId }: { usuarioId: string }) {
  const enLinea = useEnLinea();
  const envios = useEnviosPendientes(usuarioId);
  const [abierto, setAbierto] = useState(false);
  if (enLinea && envios.length === 0) return null;

  const conError = envios.filter((e) => e.estado === "error").length;
  const titulo = !enLinea ? "Sin conexión" : conError ? `${registros(conError)} por revisar` : "Sincronizando…";
  const detalle =
    envios.length === 0
      ? "Puedes registrar atenciones: se guardan en el equipo"
      : `${registros(envios.length)} ${envios.length === 1 ? "guardado" : "guardados"} en el equipo`;
  const Icono = !enLinea ? WifiOff : conError ? TriangleAlert : RefreshCw;

  return (
    <div className="px-6">
      <button
        type="button"
        role="status"
        onClick={() => setAbierto(true)}
        disabled={envios.length === 0}
        aria-label={envios.length ? `${titulo}. ${detalle}. Ver registros pendientes` : undefined}
        className="flex w-full items-center gap-2.5 rounded-[12px] border border-status-warning/40 bg-status-warning/18 px-3.5 py-2.5 text-left outline-none enabled:cursor-pointer focus-visible:shadow-focus"
      >
        <Icono size={18} className="shrink-0 text-status-warning-soft dark:text-status-warning" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-small-medium text-text-on-brand">{titulo}</span>
          <span className="truncate text-caption text-sidebar-text">{detalle}</span>
        </span>
        {envios.length > 0 && <span className="shrink-0 text-caption text-text-on-brand underline">Ver</span>}
      </button>
      <PendientesDialog abierto={abierto} onClose={() => setAbierto(false)} usuarioId={usuarioId} envios={envios} enLinea={enLinea} />
    </div>
  );
}

const ESTADO: Record<EnvioPendiente["estado"], { label: string; tone: BadgeTone }> = {
  pendiente: { label: "En espera", tone: "warning" },
  enviando: { label: "Enviando", tone: "info" },
  error: { label: "Por revisar", tone: "danger" },
};

function PendientesDialog({
  abierto,
  onClose,
  usuarioId,
  envios,
  enLinea,
}: {
  abierto: boolean;
  onClose: () => void;
  usuarioId: string;
  envios: EnvioPendiente[];
  enLinea: boolean;
}) {
  const [sincronizando, startTransition] = useTransition();

  const sincronizarAhora = () =>
    startTransition(async () => {
      const r = await sincronizarPendientes(usuarioId, { forzar: true }).catch(() => null);
      if (!r) return toast.error("No se pudo sincronizar", "Inténtalo de nuevo en unos minutos.");
      if (r.enviados) toast.success(`${registros(r.enviados)} ${r.enviados === 1 ? "enviado" : "enviados"}`, "Ya están en el sistema.");
      else if (r.conError) toast.error("Hay registros por revisar", "Corrige o descarta los marcados.");
      else if (r.pendientes) toast.info("Aún no se pudo enviar", "Se reintentará automáticamente.");
    });

  return (
    <Dialog
      open={abierto}
      onClose={onClose}
      title="Registros en el equipo"
      description="Se envían solos al recuperar la señal. No borres los datos del navegador hasta que se envíen."
      footer={
        <Button type="button" icon={RefreshCw} className="w-full" disabled={!enLinea || sincronizando || envios.length === 0} onClick={sincronizarAhora}>
          {sincronizando ? "Sincronizando…" : enLinea ? "Sincronizar ahora" : "Sin conexión"}
        </Button>
      }
    >
      {envios.length === 0 ? (
        <p className="text-body-regular text-text-secondary">No hay registros pendientes.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {envios.map((e) => (
            <EnvioItem key={e.id} envio={e} />
          ))}
        </ul>
      )}
    </Dialog>
  );
}

function EnvioItem({ envio }: { envio: EnvioPendiente }) {
  const [ocupado, startTransition] = useTransition();
  const estado = ESTADO[envio.estado];
  const falta = [
    !envio.creada && "atención",
    envio.fotos.length > 0 && (envio.fotos.length === 1 ? "1 foto" : `${envio.fotos.length} fotos`),
    envio.consumo && !envio.consumoCodigo && (envio.consumo.lineas.length === 1 ? "1 insumo" : `${envio.consumo.lineas.length} insumos`),
  ].filter(Boolean);

  const descartar = () => {
    const aviso = envio.creada
      ? `La atención ${envio.creada.codigo} ya está en el sistema. Se descartará lo que falta enviar (${falta.join(", ")}). ¿Continuar?`
      : "Se borrará este registro del equipo y no se enviará. ¿Continuar?";
    if (!window.confirm(aviso)) return;
    startTransition(async () => {
      await descartarEnvio(envio);
      toast.info("Registro descartado");
    });
  };

  return (
    <li className="flex flex-col gap-2 rounded-[12px] border border-border-default p-3">
      <div className="flex items-start gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-primary-soft text-brand-primary">
          <ClipboardList size={18} aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-small-medium text-text-primary">
            {envio.creada?.codigo ?? "Sin código aún"} · {envio.resumen.tipo}
          </span>
          <span className="truncate text-caption text-text-muted">
            {[envio.resumen.lugar, `${envio.atencion.fecha.split("-").reverse().join("/")} ${envio.atencion.hora}`].filter(Boolean).join(" · ")}
          </span>
          <span className="text-caption text-text-secondary">Por enviar: {falta.join(", ")}</span>
        </div>
        <Badge tone={estado.tone}>{estado.label}</Badge>
      </div>
      {envio.error && (
        <p className={cn("rounded-md px-2.5 py-2 text-caption", envio.estado === "error" ? "bg-status-danger-soft text-status-danger" : "bg-bg-canvas text-text-secondary")}>
          {envio.error}
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        {envio.estado === "error" && (
          <Button type="button" size="sm" variant="secondary" icon={RotateCcw} disabled={ocupado} onClick={() =>
              startTransition(async () => {
                await reintentarEnvio(envio);
                await sincronizarPendientes(envio.usuarioId).catch(() => null);
              })
            }>
            Reintentar
          </Button>
        )}
        <Button type="button" size="sm" variant="ghost" icon={Trash2} disabled={ocupado || envio.estado === "enviando"} onClick={descartar}>
          Descartar
        </Button>
      </div>
    </li>
  );
}
