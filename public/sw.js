/*
 * Service worker de AgroBlue: permite abrir la app sin conexión.
 *
 * - Páginas: primero la red; sin señal, la última copia guardada en el equipo o la página offline.
 * - Archivos de /_next/static (JS, CSS, fuentes): primero la caché; tienen nombre con hash y no cambian.
 * - Nunca se guardan las Server Actions (POST), las respuestas RSC, el login ni el cierre de sesión.
 *
 * Las páginas guardadas contienen datos del usuario: se borran al cerrar sesión, al volver al login
 * y cuando inicia sesión otra persona en el mismo equipo.
 */

const VERSION = "v1";
const BASE = `agroblue-base-${VERSION}`;
const ESTATICOS = "agroblue-estaticos";
const PAGINAS = "agroblue-paginas";
const CACHES_VIGENTES = [BASE, ESTATICOS, PAGINAS];

const PAGINA_OFFLINE = "/offline.html";
const ARCHIVOS_BASE = [PAGINA_OFFLINE, "/brand/agroblue-logo.png", "/brand/agroblue-logo-blanco.png", "/icons/icon-192.png"];
const CLAVE_USUARIO = "/__agroblue/usuario";

// Pantallas que nunca se guardan: no tienen sentido sin conexión o dependen de la sesión del momento.
const SIN_GUARDAR = ["/login", "/salir", "/cambiar-contrasena"];
const MAX_PAGINAS = 30;
const MAX_ESTATICOS = 400;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(BASE)
      .then((cache) => cache.addAll(ARCHIVOS_BASE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const nombres = await caches.keys();
      await Promise.all(
        nombres.filter((n) => n.startsWith("agroblue-") && !CACHES_VIGENTES.includes(n)).map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(primeroCache(request, ESTATICOS, MAX_ESTATICOS));
    return;
  }
  if (url.pathname.startsWith("/icons/") || url.pathname.startsWith("/brand/") || url.pathname.startsWith("/login/")) {
    event.respondWith(primeroCache(request, BASE));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(pagina(request));
  }
  // Lo demás (RSC, prefetch, API, imágenes de Storage) va directo a la red.
});

// Las instrucciones se atienden una tras otra: borrar lo guardado nunca se cruza con una precarga.
let cola = Promise.resolve();
const enCola = (tarea) => (cola = cola.then(tarea, tarea));

self.addEventListener("message", (event) => {
  // Solo se aceptan instrucciones de páginas de la propia app.
  if (event.origin && event.origin !== self.location.origin) return;
  const datos = event.data;
  if (!datos || typeof datos !== "object") return;

  if (datos.tipo === "precachear" && Array.isArray(datos.urls)) {
    event.waitUntil(enCola(() => precachear(datos.urls.slice(0, 5))));
  } else if (datos.tipo === "usuario" && typeof datos.id === "string") {
    event.waitUntil(enCola(() => cambiarUsuario(datos.id)));
  } else if (datos.tipo === "limpiar") {
    event.waitUntil(enCola(() => limpiarPaginas()));
  }
});

/** Caché primero; si no está, se descarga y se guarda. */
async function primeroCache(request, nombre, maximo) {
  const cache = await caches.open(nombre);
  const guardada = await cache.match(request, { ignoreVary: true });
  if (guardada) return guardada;
  const respuesta = await fetch(request);
  if (respuesta.ok && respuesta.type === "basic") {
    await cache.put(request, respuesta.clone());
    if (maximo) await recortar(cache, maximo);
  }
  return respuesta;
}

/** Red primero; sin conexión, la última copia guardada de esa pantalla o la página offline. */
async function pagina(request) {
  const url = new URL(request.url);
  try {
    const respuesta = await fetch(request);
    const destino = new URL(respuesta.url || request.url);
    if (destino.pathname === "/login" && respuesta.ok) {
      // Sin sesión: lo guardado del usuario anterior ya no debe mostrarse.
      await limpiarPaginas();
    } else if (sePuedeGuardar(respuesta, url)) {
      await guardarPagina(url, respuesta.clone());
    }
    return respuesta;
  } catch {
    const cache = await caches.open(PAGINAS);
    const guardada =
      (await cache.match(clavePagina(url), { ignoreVary: true })) ??
      (await cache.match(url.origin + url.pathname, { ignoreVary: true, ignoreSearch: true }));
    if (guardada) return guardada;
    const offline = await caches.match(PAGINA_OFFLINE, { cacheName: BASE });
    return offline ?? Response.error();
  }
}

function sePuedeGuardar(respuesta, url) {
  return (
    respuesta.status === 200 &&
    respuesta.type === "basic" &&
    !respuesta.redirected &&
    (respuesta.headers.get("content-type") ?? "").includes("text/html") &&
    !SIN_GUARDAR.includes(url.pathname)
  );
}

function clavePagina(url) {
  return url.origin + url.pathname + url.search;
}

async function guardarPagina(url, respuesta) {
  const cache = await caches.open(PAGINAS);
  await cache.put(clavePagina(url), respuesta);
  await recortar(cache, MAX_PAGINAS);
}

/**
 * Descarga y guarda pantallas clave (por ejemplo, el registro de atenciones) para tenerlas sin señal,
 * junto con los archivos JS y CSS que necesitan.
 */
async function precachear(urls) {
  const estaticos = await caches.open(ESTATICOS);
  for (const ruta of urls) {
    if (typeof ruta !== "string" || !ruta.startsWith("/")) continue;
    const url = new URL(ruta, self.location.origin);
    try {
      const respuesta = await fetch(url, { credentials: "same-origin", cache: "no-store" });
      if (!sePuedeGuardar(respuesta, url)) continue;
      const html = await respuesta.clone().text();
      await guardarPagina(url, respuesta);

      const archivos = new Set(html.match(/\/_next\/static\/[^"'\s()\\<>]+/g) ?? []);
      for (const archivo of archivos) {
        if (await estaticos.match(archivo, { ignoreVary: true })) continue;
        try {
          const r = await fetch(archivo);
          if (r.ok) await estaticos.put(archivo, r);
        } catch {
          // Sin señal a mitad de la descarga: se completa la próxima vez.
        }
      }
    } catch {
      // Sin señal: se intentará en la próxima apertura.
    }
  }
  await recortar(estaticos, MAX_ESTATICOS);
}

/** Si inicia sesión otra persona en este equipo, se borran las pantallas guardadas de la anterior. */
async function cambiarUsuario(id) {
  const cache = await caches.open(BASE);
  const anterior = await cache.match(CLAVE_USUARIO);
  const idAnterior = anterior ? await anterior.text() : null;
  if (idAnterior !== id) {
    await limpiarPaginas();
    await cache.put(CLAVE_USUARIO, new Response(id));
  }
}

async function limpiarPaginas() {
  await caches.delete(PAGINAS);
  const cache = await caches.open(BASE);
  await cache.delete(CLAVE_USUARIO);
}

/** Borra las entradas más antiguas cuando la caché supera el máximo. */
async function recortar(cache, maximo) {
  const claves = await cache.keys();
  for (const clave of claves.slice(0, Math.max(0, claves.length - maximo))) {
    await cache.delete(clave);
  }
}
