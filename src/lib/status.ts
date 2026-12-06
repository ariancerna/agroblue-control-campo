import type { BadgeTone } from "@/components/ui/badge";

export type EstadoAtencion =
  | "BORRADOR"
  | "PENDIENTE"
  | "EN_PROCESO"
  | "EN_REVISION"
  | "COMPLETADA";

export const estadoAtencion: Record<
  EstadoAtencion,
  { label: string; tone: BadgeTone }
> = {
  BORRADOR: { label: "Borrador", tone: "neutral" },
  PENDIENTE: { label: "Pendiente", tone: "warning" },
  EN_PROCESO: { label: "En proceso", tone: "info" },
  EN_REVISION: { label: "En revisión", tone: "info" },
  COMPLETADA: { label: "Completado", tone: "success" },
};
