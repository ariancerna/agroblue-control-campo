import type { Rol } from "@/generated/prisma/enums";

/** Constantes compartidas entre el servidor y el cliente de la pantalla de usuarios. */

export type PestanaUsuarios = "todos" | "activos" | "inactivos";

export const PESTANAS_USUARIOS: { value: PestanaUsuarios; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "activos", label: "Activos" },
  { value: "inactivos", label: "Inactivos" },
];

export type FiltrosUsuarios = { pestana: PestanaUsuarios; q: string };

export const DOMINIO_CORREO = "agroblue.pe";

export const MIN_PASSWORD = 8;

/** Encabezados cortos de la matriz de permisos. */
export const ROL_COLUMNA: Record<Rol, string> = {
  ADMINISTRADOR: "Adm.",
  JEFE_CAMPO: "Jefe",
  SUPERVISOR: "Sup.",
  ALMACEN: "Alm.",
  SOPORTE_TI: "TI",
};

export type DatosUsuario = {
  nombres: string;
  apellidos: string;
  usuario: string;
  email: string;
  rol: Rol;
  sectorId: string | null;
};
