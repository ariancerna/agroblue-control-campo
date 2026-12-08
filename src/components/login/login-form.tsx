"use client";

import { useActionState, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { iniciarSesion, type EstadoLogin } from "@/app/login/actions";
import { cn } from "@/lib/cn";
import { AccessHelpDialog, type MotivoAyuda } from "./access-help-dialog";
import { AccessAlert } from "./access-layout";
import { LoginButton, LoginField, LoginLinkButton, PasswordToggle, focoVisible } from "./login-controls";

export function LoginForm() {
  const [estado, accionLogin, ingresando] = useActionState<EstadoLogin, FormData>(iniciarSesion, {});
  const formulario = useRef<HTMLFormElement>(null);
  const [verPassword, setVerPassword] = useState(false);
  // Desmarcado por defecto: en el fundo hay tablets que usan varias personas.
  const [recordar, setRecordar] = useState(false);
  // La ayuda de acceso se abre en una ventana aparte para que Enter siempre inicie sesión.
  const [ayuda, setAyuda] = useState<{ motivo: MotivoAyuda | null; usuario: string; vez: number }>({
    motivo: null,
    usuario: "",
    vez: 0,
  });

  function abrirAyuda(motivo: MotivoAyuda) {
    const usuario = String(new FormData(formulario.current ?? undefined).get("usuario") ?? "").trim();
    // La clave nueva reinicia la ventana: cada apertura empieza sin mensajes previos.
    setAyuda((previa) => ({ motivo, usuario, vez: previa.vez + 1 }));
  }

  const conError = Boolean(estado.error) && !ingresando;

  return (
    <>
      <form ref={formulario} action={accionLogin} className="mt-8 flex flex-col gap-5">
        <LoginField
          label="Usuario"
          name="usuario"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          required
          defaultValue={estado.usuario}
          invalid={conError}
          hint="El usuario asignado por Soporte TI."
        />

        <LoginField
          label="Contraseña"
          name="password"
          type={verPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          invalid={conError}
          trailing={<PasswordToggle visible={verPassword} onToggle={() => setVerPassword((v) => !v)} />}
        />

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-[14px] leading-5 text-login-text">
            <input
              type="checkbox"
              name="recordar"
              checked={recordar}
              onChange={(e) => setRecordar(e.target.checked)}
              className={cn("size-[18px] cursor-pointer accent-login-leaf", focoVisible)}
            />
            Recordar este equipo
          </label>
          <LoginLinkButton onClick={() => abrirAyuda("contrasena")} className="text-[14px] leading-5">
            ¿Olvidaste tu contraseña?
          </LoginLinkButton>
        </div>

        <LoginButton type="submit" className="mt-1 w-full" disabled={ingresando} aria-busy={ingresando}>
          {ingresando && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
          {ingresando ? "Ingresando..." : "Ingresar"}
        </LoginButton>

        {conError && <AccessAlert>{estado.error}</AccessAlert>}
      </form>

      <p className="mt-6 text-center text-[14px] leading-5 text-login-text-muted">
        ¿No puedes ingresar?{" "}
        <LoginLinkButton onClick={() => abrirAyuda("acceso")}>Reportar a Mesa de ayuda</LoginLinkButton>
      </p>

      <AccessHelpDialog
        key={ayuda.vez}
        motivo={ayuda.motivo}
        usuarioInicial={ayuda.usuario}
        onClose={() => setAyuda((previa) => ({ ...previa, motivo: null }))}
      />
    </>
  );
}
