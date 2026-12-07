"use client";

import { useEffect } from "react";
import { olvidarPantallas, registrarServiceWorker } from "@/lib/offline/service-worker";

/** Registra el service worker en todas las pantallas, también en el inicio de sesión. */
export function RegistroServiceWorker() {
  useEffect(() => {
    registrarServiceWorker();
    // En el login no hay sesión: no deben quedar guardadas pantallas con datos de nadie.
    if (window.location.pathname === "/login") olvidarPantallas();
  }, []);
  return null;
}
