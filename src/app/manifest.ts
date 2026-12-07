import type { MetadataRoute } from "next";

/** Permite instalar AgroBlue en el celular como una aplicación (pantalla completa, con su ícono). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "AgroBlue · Control de atenciones e insumos",
    short_name: "AgroBlue",
    description: "Registro de atenciones en campo e insumos del Fundo Villa Alegre, también sin conexión.",
    lang: "es-PE",
    start_url: "/panel",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f6fb",
    theme_color: "#3d4fd1",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
