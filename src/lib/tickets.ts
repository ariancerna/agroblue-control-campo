import type { BadgeTone } from "@/components/ui/badge";
import type { CategoriaTicket, EstadoTicket, Prioridad, TipoTicket } from "@/generated/prisma/enums";

export const TIPO_TICKET: Record<TipoTicket, string> = { INCIDENCIA: "Incidencia", SOLICITUD: "Solicitud" };

export const CATEGORIA_TICKET: Record<CategoriaTicket, { nombre: string; corto: string }> = {
  SINCRONIZACION: { nombre: "Sincronización de datos", corto: "Sincronización" },
  ACCESO: { nombre: "Acceso al sistema", corto: "Acceso" },
  EQUIPO: { nombre: "Equipo o dispositivo", corto: "Equipo" },
  REPORTES: { nombre: "Reportes", corto: "Reportes" },
  USUARIOS: { nombre: "Usuarios y permisos", corto: "Usuarios" },
  CATALOGO: { nombre: "Catálogo de insumos", corto: "Catálogo" },
  RENDIMIENTO: { nombre: "Rendimiento del sistema", corto: "Rendimiento" },
  OTRO: { nombre: "Otro", corto: "Otro" },
};

export const PRIORIDAD_INFO: Record<Prioridad, { nombre: string; tono: BadgeTone; punto: string; impacto: string }> = {
  ALTA: { nombre: "Alta", tono: "danger", punto: "bg-status-danger", impacto: "Alto" },
  MEDIA: { nombre: "Media", tono: "warning", punto: "bg-status-warning", impacto: "Medio" },
  BAJA: { nombre: "Baja", tono: "neutral", punto: "bg-text-muted", impacto: "Bajo" },
};

/** Estado visible en la lista (agrupa los pasos ITIL). */
export const ESTADO_TICKET: Record<EstadoTicket, { label: string; tone: BadgeTone; paso: string }> = {
  REGISTRADO: { label: "Abierto", tone: "brand", paso: "Registrado" },
  CLASIFICADO: { label: "Abierto", tone: "brand", paso: "Clasificado" },
  EN_DIAGNOSTICO: { label: "En atención", tone: "info", paso: "Diagnóstico" },
  RESUELTO: { label: "Resuelto", tone: "success", paso: "Resuelto" },
  CERRADO: { label: "Cerrado", tone: "neutral", paso: "Cerrado" },
};

export const PASOS_ITIL: EstadoTicket[] = ["REGISTRADO", "CLASIFICADO", "EN_DIAGNOSTICO", "RESUELTO", "CERRADO"];

export type PestanaTickets = "todos" | "abiertos" | "atencion" | "resueltos";

export const PESTANAS_TICKETS: { value: PestanaTickets; label: string; estados: EstadoTicket[] | null }[] = [
  { value: "todos", label: "Todos", estados: null },
  { value: "abiertos", label: "Abiertos", estados: ["REGISTRADO", "CLASIFICADO"] },
  { value: "atencion", label: "En atención", estados: ["EN_DIAGNOSTICO"] },
  { value: "resueltos", label: "Resueltos", estados: ["RESUELTO", "CERRADO"] },
];

/** Código para la URL: "#T-0142" → "T-0142". */
export const codigoEnRuta = (codigo: string) => codigo.replace(/^#/, "");

/** "1h 20m" · "45m" · "6 h" */
export function duracionCorta(ms: number): string {
  const minutos = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h} h` : `${h}h ${m}m`;
}

/** "1 h 20 min" · "45 min" · "4 h" */
export function duracionLarga(ms: number): string {
  const minutos = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Usuarios de la mesa de ayuda que atienden tickets (ven todos y cambian su estado). */
export const ROLES_AGENTE = ["SOPORTE_TI", "ADMINISTRADOR"] as const;
