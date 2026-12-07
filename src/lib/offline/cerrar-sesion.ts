"use client";

import type { FormEvent } from "react";
import { enviosEnElEquipo } from "./cola";
import { olvidarPantallas } from "./service-worker";

/**
 * Antes de cerrar sesión: avisa si quedan registros sin enviar y borra del equipo
 * las pantallas guardadas para usar sin conexión.
 */
export function alCerrarSesion(evento: FormEvent<HTMLFormElement>) {
  const pendientes = enviosEnElEquipo().length;
  if (pendientes > 0) {
    const cuantos = pendientes === 1 ? "Hay 1 registro guardado" : `Hay ${pendientes} registros guardados`;
    const seguir = window.confirm(
      `${cuantos} en este equipo que aún no se envía${pendientes === 1 ? "" : "n"}.\n\n` +
        "No se pierde: se enviará cuando vuelvas a iniciar sesión con tu cuenta en este equipo y haya señal.\n\n" +
        "¿Cerrar sesión de todas formas?",
    );
    if (!seguir) {
      evento.preventDefault();
      return;
    }
  }
  olvidarPantallas();
}
