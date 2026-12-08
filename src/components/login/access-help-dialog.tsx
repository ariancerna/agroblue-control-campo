"use client";

import { useActionState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { reportarProblemaDeAcceso, type EstadoAyuda } from "@/app/login/actions";
import { cn } from "@/lib/cn";
import { LoginButton, LoginField, focoVisible } from "./login-controls";

export type MotivoAyuda = "contrasena" | "acceso";

const TEXTOS: Record<MotivoAyuda, { titulo: string; descripcion: string }> = {
  contrasena: {
    titulo: "Restablecer contraseña",
    descripcion:
      "Las contraseñas las restablece Soporte TI. Envía el reporte y te darán una contraseña temporal; al ingresar, el sistema te pedirá crear una nueva.",
  },
  acceso: {
    titulo: "Reportar problema de acceso",
    descripcion:
      "Se registrará un ticket en la Mesa de ayuda a tu nombre. Soporte TI revisará tu cuenta y se comunicará contigo.",
  },
};

/** Reporte desde el inicio de sesión: crea un ticket de acceso a nombre del usuario indicado. */
export function AccessHelpDialog({
  motivo,
  usuarioInicial,
  onClose,
}: {
  motivo: MotivoAyuda | null;
  usuarioInicial: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [estado, enviar, enviando] = useActionState<EstadoAyuda, FormData>(reportarProblemaDeAcceso, {});
  const textos = TEXTOS[motivo ?? "acceso"];
  const enviado = Boolean(estado.mensaje);

  // Dialog nativo: atrapa el foco, cierra con Escape y devuelve el foco al enlace que lo abrió.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (motivo && !dialog.open) {
      dialog.showModal();
      // showModal enfoca el primer control (el botón de cerrar): se empieza por el campo Usuario.
      dialog.querySelector<HTMLInputElement>("input:not([type='hidden'])")?.focus();
    }
    if (!motivo && dialog.open) dialog.close();
  }, [motivo]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="ayuda-acceso-titulo"
      className="m-auto w-[calc(100%-2rem)] max-w-[460px] rounded-[8px] border border-login-divider bg-login-surface p-0 text-login-text backdrop:bg-login-shade/50"
    >
      {motivo && (
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-start gap-4">
            <h2 id="ayuda-acceso-titulo" className="min-w-0 flex-1 text-[18px] leading-[26px] font-semibold">
              {textos.titulo}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className={cn(
                "-mt-1 -mr-2 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-login-text-muted hover:bg-login-subtle hover:text-login-text",
                focoVisible,
              )}
            >
              <X size={18} aria-hidden />
            </button>
          </div>

          {enviado ? (
            <>
              <p
                role="status"
                className="rounded-[6px] border border-login-success/30 bg-login-success-soft px-4 py-3.5 text-[15px] leading-[22px] text-login-success"
              >
                {/* Mismo mensaje exista o no la cuenta: no revela qué usuarios existen. */}
                {estado.mensaje}
              </p>
              <div className="flex justify-end">
                <LoginButton onClick={onClose} autoFocus>
                  Cerrar
                </LoginButton>
              </div>
            </>
          ) : (
            <form action={enviar} className="flex flex-col gap-5">
              <p className="text-[15px] leading-[22px] text-login-text-secondary">{textos.descripcion}</p>
              <input type="hidden" name="motivo" value={motivo} />
              <LoginField
                label="Usuario"
                name="usuario"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                autoFocus
                defaultValue={usuarioInicial}
                error={estado.error}
                hint="El usuario con el que ingresas al sistema."
              />
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <LoginButton variant="secondary" onClick={onClose}>
                  Cancelar
                </LoginButton>
                <LoginButton type="submit" disabled={enviando} aria-busy={enviando}>
                  {enviando ? "Enviando..." : "Enviar reporte"}
                </LoginButton>
              </div>
            </form>
          )}
        </div>
      )}
    </dialog>
  );
}
