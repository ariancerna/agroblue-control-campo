"use client";

import { olvidarPantallas } from "./service-worker";

/** Antes de cerrar sesión: borra del equipo las pantallas guardadas para usar sin conexión. */
export function alCerrarSesion() {
  olvidarPantallas();
}
