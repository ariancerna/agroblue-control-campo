import type { Rol } from "@/generated/prisma/enums";

export type Modulo =
  | "atenciones"
  | "insumos"
  | "historial"
  | "reportes"
  | "stock"
  | "mesaAyuda"
  | "usuarios";

/** "edita" = registrar y editar · "lectura" = solo lectura · null = sin acceso */
export type NivelAcceso = "edita" | "lectura" | null;

export const ROLES: Rol[] = ["ADMINISTRADOR", "JEFE_CAMPO", "SUPERVISOR", "ALMACEN", "SOPORTE_TI"];

export const MODULOS: { clave: Modulo; nombre: string }[] = [
  { clave: "atenciones", nombre: "Atenciones" },
  { clave: "insumos", nombre: "Insumos" },
  { clave: "historial", nombre: "Historial" },
  { clave: "reportes", nombre: "Reportes" },
  { clave: "stock", nombre: "Stock" },
  { clave: "mesaAyuda", nombre: "Mesa de ayuda" },
  { clave: "usuarios", nombre: "Usuarios" },
];

export const MATRIZ_PERMISOS: Record<Modulo, Record<Rol, NivelAcceso>> = {
  atenciones: { ADMINISTRADOR: "edita", JEFE_CAMPO: "edita", SUPERVISOR: "edita", ALMACEN: "lectura", SOPORTE_TI: null },
  insumos: { ADMINISTRADOR: "edita", JEFE_CAMPO: "edita", SUPERVISOR: "edita", ALMACEN: "edita", SOPORTE_TI: null },
  historial: { ADMINISTRADOR: "edita", JEFE_CAMPO: "edita", SUPERVISOR: "edita", ALMACEN: "lectura", SOPORTE_TI: "lectura" },
  reportes: { ADMINISTRADOR: "edita", JEFE_CAMPO: "edita", SUPERVISOR: "lectura", ALMACEN: "lectura", SOPORTE_TI: null },
  stock: { ADMINISTRADOR: "edita", JEFE_CAMPO: "lectura", SUPERVISOR: null, ALMACEN: "edita", SOPORTE_TI: null },
  mesaAyuda: { ADMINISTRADOR: "edita", JEFE_CAMPO: "edita", SUPERVISOR: "edita", ALMACEN: "edita", SOPORTE_TI: "edita" },
  usuarios: { ADMINISTRADOR: "edita", JEFE_CAMPO: null, SUPERVISOR: null, ALMACEN: null, SOPORTE_TI: "edita" },
};

export function nivelDeAcceso(rol: Rol, modulo: Modulo): NivelAcceso {
  return MATRIZ_PERMISOS[modulo][rol];
}

export function puedeVer(rol: Rol, modulo: Modulo): boolean {
  return nivelDeAcceso(rol, modulo) !== null;
}

export function puedeEditar(rol: Rol, modulo: Modulo): boolean {
  return nivelDeAcceso(rol, modulo) === "edita";
}

/** Módulo al que pertenece cada ruta de la aplicación (el panel general lo ven todos). */
export const MODULO_POR_RUTA: Record<string, Modulo | null> = {
  "/panel": null,
  "/atenciones": "atenciones",
  "/insumos": "insumos",
  "/historial": "historial",
  "/reportes": "reportes",
  "/stock": "stock",
  "/mesa-de-ayuda": "mesaAyuda",
  "/usuarios": "usuarios",
};
