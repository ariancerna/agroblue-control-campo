"use client";

import { useSyncExternalStore } from "react";

/**
 * Registros guardados en el equipo (IndexedDB) a la espera de enviarse al servidor.
 * Cada envío es una atención con sus fotos y sus insumos; se identifica con el `clienteId`
 * de la atención, así que reenviarlo nunca crea registros duplicados en el servidor.
 */

export type FotoPendiente = { id: string; nombre: string; tipo: string; tamano: number; blob: Blob };
export type LineaPendiente = { insumoId: string; cantidad: number };

export type EnvioPendiente = {
  /** clienteId de la atención. */
  id: string;
  /** Quién lo registró: solo se envía con la sesión de esa misma persona. */
  usuarioId: string;
  creadoEn: number;
  estado: "pendiente" | "enviando" | "error";
  intentos: number;
  proximoIntento: number;
  /** Último motivo por el que no se pudo enviar. */
  error: string | null;
  /** Datos para mostrarlo en la lista sin consultar catálogos. */
  resumen: { tipo: string; lugar: string };
  atencion: { fecha: string; hora: string; tipoId: string; loteId: string; responsableId: string; descripcion: string };
  /** La atención se registró sin señal (y no solo sus fotos o insumos). */
  sinConexion: boolean;
  /** La atención ya existe en el servidor. */
  creada: { id: string; codigo: string } | null;
  /** Fotos que aún no se suben. */
  fotos: FotoPendiente[];
  consumo: { clienteId: string; entregadoPorId: string; lineas: LineaPendiente[] } | null;
  consumoCodigo: string | null;
};

const BASE_DE_DATOS = "agroblue-offline";
const ALMACEN = "envios";
const CANAL = "agroblue-cola";

let conexion: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  conexion ??= new Promise((resolver, rechazar) => {
    const solicitud = indexedDB.open(BASE_DE_DATOS, 1);
    solicitud.onupgradeneeded = () => {
      const db = solicitud.result;
      if (!db.objectStoreNames.contains(ALMACEN)) db.createObjectStore(ALMACEN, { keyPath: "id" });
    };
    solicitud.onsuccess = () => resolver(solicitud.result);
    solicitud.onerror = () => {
      conexion = null;
      rechazar(solicitud.error);
    };
  });
  return conexion;
}

async function operar<T>(modo: IDBTransactionMode, accion: (almacen: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  return new Promise((resolver, rechazar) => {
    const tx = db.transaction(ALMACEN, modo);
    const solicitud = accion(tx.objectStore(ALMACEN));
    tx.oncomplete = () => resolver(solicitud.result);
    tx.onerror = () => rechazar(tx.error);
    tx.onabort = () => rechazar(tx.error);
  });
}

export async function listarEnvios(): Promise<EnvioPendiente[]> {
  const todos = await operar<EnvioPendiente[]>("readonly", (a) => a.getAll());
  return todos.sort((x, y) => x.creadoEn - y.creadoEn);
}

export async function obtenerEnvio(id: string): Promise<EnvioPendiente | undefined> {
  return operar<EnvioPendiente | undefined>("readonly", (a) => a.get(id));
}

export async function guardarEnvio(envio: EnvioPendiente) {
  await operar("readwrite", (a) => a.put(envio));
  avisarCambio();
}

export async function borrarEnvio(id: string) {
  await operar("readwrite", (a) => a.delete(id));
  avisarCambio();
}

/** Pide al navegador que no borre estos datos para liberar espacio. */
export function pedirAlmacenamientoPersistente() {
  navigator.storage?.persist?.().catch(() => {});
}

// ---------------------------------------------------------------------------
// Estado en memoria para la interfaz (se actualiza en todas las pestañas).
// ---------------------------------------------------------------------------

const SIN_ENVIOS: EnvioPendiente[] = [];
let instantanea: EnvioPendiente[] = SIN_ENVIOS;
let cargada = false;
const oyentes = new Set<() => void>();
let canal: BroadcastChannel | null = null;

async function recargar() {
  try {
    instantanea = await listarEnvios();
  } catch {
    instantanea = SIN_ENVIOS;
  }
  cargada = true;
  oyentes.forEach((o) => o());
}

function avisarCambio() {
  canal?.postMessage("cambio");
  void recargar();
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  if (!canal && typeof BroadcastChannel !== "undefined") {
    canal = new BroadcastChannel(CANAL);
    canal.onmessage = () => void recargar();
  }
  if (!cargada) void recargar();
  return () => {
    oyentes.delete(oyente);
  };
}

/** Envíos guardados en el equipo, de cualquier usuario (para avisar antes de cerrar sesión). */
export function enviosEnElEquipo() {
  return instantanea;
}

/** Envíos guardados en el equipo por este usuario, actualizados en vivo. */
export function useEnviosPendientes(usuarioId: string) {
  const todos = useSyncExternalStore(
    suscribir,
    () => instantanea,
    () => SIN_ENVIOS,
  );
  return todos.filter((e) => e.usuarioId === usuarioId);
}
