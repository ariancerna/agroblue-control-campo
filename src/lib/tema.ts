/** Preferencia de tema guardada en el equipo: "sistema" sigue la configuración del dispositivo. */
export type Tema = "sistema" | "claro" | "oscuro";

export const CLAVE_TEMA = "agroblue-tema";

/**
 * Se ejecuta en <head> antes de pintar la página, para que no se vea un destello del tema claro.
 * Debe ser autónomo: no puede importar nada.
 */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("${CLAVE_TEMA}");var o=t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.tema=o?"oscuro":"claro";}catch(e){}})();`;
