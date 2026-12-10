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

type AccesoRuta = { modulo: Modulo; nivel: Exclude<NivelAcceso, null> };

/**
 * Módulo y nivel que exige cada ruta del menú; debe coincidir con el `requerirPermiso` de su página.
 * El panel general lo ven todos. Atenciones e Insumos son formularios de registro: piden "edita",
 * así que un rol de solo lectura no los ve en el menú (consulta las atenciones en el Historial).
 */
export const ACCESO_POR_RUTA: Record<string, AccesoRuta | null> = {
  "/panel": null,
  "/atenciones": { modulo: "atenciones", nivel: "edita" },
  "/insumos": { modulo: "insumos", nivel: "edita" },
  "/historial": { modulo: "historial", nivel: "lectura" },
  "/reportes": { modulo: "reportes", nivel: "lectura" },
  "/stock": { modulo: "stock", nivel: "lectura" },
  "/mesa-de-ayuda": { modulo: "mesaAyuda", nivel: "lectura" },
  "/usuarios": { modulo: "usuarios", nivel: "lectura" },
};

/** Si el rol puede entrar a la ruta con el nivel que exige su página. */
export function puedeEntrar(rol: Rol, acceso: AccesoRuta | null): boolean {
  if (!acceso) return true;
  return acceso.nivel === "edita" ? puedeEditar(rol, acceso.modulo) : puedeVer(rol, acceso.modulo);
}
