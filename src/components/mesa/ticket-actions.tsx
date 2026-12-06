"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardCheck, Lock, Stethoscope, TrendingUp } from "lucide-react";
import { avanzarTicket, cerrarTicket, escalarTicket, type ResultadoTicket } from "@/app/(app)/mesa-de-ayuda/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { EstadoTicket } from "@/generated/prisma/enums";

type TicketActionsProps = {
  ticketId: string;
  estado: EstadoTicket;
  permisos: { escalar: boolean; avanzar: boolean; cerrar: boolean };
};

/** Botón del siguiente paso ITIL según el estado actual. */
const SIGUIENTE: Partial<Record<EstadoTicket, { label: string; icon: typeof Check; variant: "primary" | "success" }>> = {
  REGISTRADO: { label: "Clasificar y asignarme", icon: ClipboardCheck, variant: "primary" },
  CLASIFICADO: { label: "Iniciar diagnóstico", icon: Stethoscope, variant: "primary" },
  EN_DIAGNOSTICO: { label: "Marcar como resuelto", icon: Check, variant: "success" },
};

const AVISO: Partial<Record<EstadoTicket, string>> = {
  REGISTRADO: "Ticket clasificado y asignado a ti",
  CLASIFICADO: "Diagnóstico iniciado",
  EN_DIAGNOSTICO: "Ticket marcado como resuelto",
};

export function TicketActions({ ticketId, estado, permisos }: TicketActionsProps) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const ejecutar = (accion: (id: string) => Promise<ResultadoTicket>, exito: string) =>
    startTransition(async () => {
      setError(null);
      const r = await accion(ticketId);
      if (!r.ok) setError(r.error ?? "No se pudo completar la acción.");
      else toast.success(exito);
      router.refresh();
    });

  const siguiente = permisos.avanzar ? SIGUIENTE[estado] : undefined;
  if (!permisos.escalar && !siguiente && !permisos.cerrar) return null;

  return (
    <div className="flex flex-col items-start gap-2 md:items-end">
      <div className="flex flex-wrap items-center gap-3">
        {permisos.escalar && (
          <Button variant="secondary" icon={TrendingUp} disabled={pendiente} onClick={() => ejecutar(escalarTicket, "Ticket escalado a nivel 2")}>
            Escalar a nivel 2
          </Button>
        )}
        {siguiente && (
          <Button variant={siguiente.variant} icon={siguiente.icon} disabled={pendiente} onClick={() => ejecutar(avanzarTicket, AVISO[estado] ?? "Ticket actualizado")}>
            {siguiente.label}
          </Button>
        )}
        {permisos.cerrar && (
          <Button icon={Lock} disabled={pendiente} onClick={() => ejecutar(cerrarTicket, "Ticket cerrado")}>
            Cerrar ticket
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-caption text-status-danger">
          {error}
        </p>
      )}
    </div>
  );
}
