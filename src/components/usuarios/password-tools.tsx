"use client";

import { useEffect, useState } from "react";
import { Check, Copy, WandSparkles } from "lucide-react";
import { toast } from "@/components/ui/toast";

// Sin caracteres que se confunden al dictar o leer (0/O, 1/l/I).
const MINUSCULAS = "abcdefghijkmnpqrstuvwxyz";
const MAYUSCULAS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const NUMEROS = "23456789";
const SIMBOLOS = "!@#$%*?-_";
const TODOS = MINUSCULAS + MAYUSCULAS + NUMEROS + SIMBOLOS;
const LONGITUD = 14;

/** Índice aleatorio uniforme en [0, max) con el generador criptográfico del navegador. */
function aleatorio(max: number): number {
  const limite = Math.floor(0x100000000 / max) * max; // descarta valores que sesgarían el resultado
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0] >= limite);
  return buffer[0] % max;
}

/** Contraseña de 14 caracteres con minúsculas, mayúsculas, números y símbolos. */
export function generarContrasena(): string {
  const elegir = (juego: string) => juego[aleatorio(juego.length)];
  const caracteres = [elegir(MINUSCULAS), elegir(MAYUSCULAS), elegir(NUMEROS), elegir(SIMBOLOS)];
  while (caracteres.length < LONGITUD) caracteres.push(elegir(TODOS));
  // Mezcla (Fisher-Yates) para que los obligatorios no queden siempre al inicio.
  for (let i = caracteres.length - 1; i > 0; i--) {
    const j = aleatorio(i + 1);
    [caracteres[i], caracteres[j]] = [caracteres[j], caracteres[i]];
  }
  return caracteres.join("");
}

const BOTON =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-small-medium text-brand-primary outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:text-text-muted";

/** Botón para copiar la contraseña; muestra una marca de listo durante unos segundos. */
export function CopyPasswordButton({ valor }: { valor: string }) {
  const [copiada, setCopiada] = useState(false);

  useEffect(() => {
    if (!copiada) return;
    const t = setTimeout(() => setCopiada(false), 2000);
    return () => clearTimeout(t);
  }, [copiada]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiada(true);
      toast.success("Contraseña copiada", "Compártela solo con la persona, por un medio seguro.");
    } catch {
      toast.error("No se pudo copiar", "Selecciona la contraseña y cópiala manualmente.");
    }
  }

  return (
    <button type="button" onClick={copiar} disabled={!valor} className={BOTON}>
      {copiada ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      {copiada ? "Copiada" : "Copiar"}
    </button>
  );
}

/** Acciones bajo el campo de contraseña temporal: generar una segura y copiarla. */
export function PasswordTools({ valor, onGenerar }: { valor: string; onGenerar: (contrasena: string) => void }) {
  return (
    <div className="flex items-center gap-5">
      <button type="button" onClick={() => onGenerar(generarContrasena())} className={BOTON}>
        <WandSparkles size={16} aria-hidden />
        Generar contraseña segura
      </button>
      <CopyPasswordButton valor={valor} />
    </div>
  );
}
