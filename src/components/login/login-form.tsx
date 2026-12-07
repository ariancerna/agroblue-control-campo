"use client";

import { useActionState, useRef, useState } from "react";
import { Check, ChevronRight, Eye, EyeOff, LifeBuoy, ShieldCheck } from "lucide-react";
import { iniciarSesion, type EstadoLogin } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { AccessHelpDialog, type MotivoAyuda } from "./access-help-dialog";

export function LoginForm() {
  const [estado, accionLogin, ingresando] = useActionState<EstadoLogin, FormData>(iniciarSesion, {});
  const formulario = useRef<HTMLFormElement>(null);
  const [verPassword, setVerPassword] = useState(false);
  const [recordar, setRecordar] = useState(true);
  // Ayuda de acceso: se abre en una ventana aparte para que Enter siempre inicie sesión.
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

  return (
    <>
      <form ref={formulario} action={accionLogin} className="flex w-full max-w-[400px] flex-col items-start gap-5">
        <div className="flex w-full flex-col gap-2">
          <p className="text-overline uppercase text-brand-primary">Bienvenido de nuevo</p>
          <h1 className="text-h1 text-text-primary">Inicia sesión</h1>
          <p className="text-body-regular text-text-secondary">
            Ingresa con el usuario asignado por el área de Soporte TI.
          </p>
        </div>

        <Field
          label="Usuario"
          name="usuario"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          required
          defaultValue={estado.usuario}
          error={Boolean(estado.error)}
        />

        <Field
          label="Contraseña"
          name="password"
          inputType={verPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          error={Boolean(estado.error)}
          helper={estado.error}
          trailing={
            <button
              type="button"
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="shrink-0 cursor-pointer text-text-muted outline-none"
            >
              {verPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          }
        />

        <div className="flex w-full items-center">
          <label className="flex min-w-px flex-1 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              name="recordar"
              checked={recordar}
              onChange={(e) => setRecordar(e.target.checked)}
              className="peer sr-only"
            />
            <span
              className={
                recordar
                  ? "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] bg-brand-primary peer-focus-visible:shadow-focus"
                  : "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-border-strong bg-bg-surface peer-focus-visible:shadow-focus"
              }
              aria-hidden
            >
              {recordar && <Check size={12} className="text-text-on-brand" />}
            </span>
            <span className="text-small-regular whitespace-nowrap text-text-secondary">Recordar este equipo</span>
          </label>
          <button
            type="button"
            onClick={() => abrirAyuda("contrasena")}
            className="cursor-pointer rounded-sm text-small-medium whitespace-nowrap text-brand-primary outline-none focus-visible:shadow-focus"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={ingresando}>
          {ingresando ? "Ingresando…" : "Ingresar al sistema"}
        </Button>

        <div className="flex w-full items-center gap-3">
          <div className="h-px min-w-px flex-1 bg-border-default" />
          <p className="text-caption whitespace-nowrap text-text-muted">Acceso seguro</p>
          <div className="h-px min-w-px flex-1 bg-border-default" />
        </div>

        <button
          type="button"
          onClick={() => abrirAyuda("acceso")}
          className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] border border-border-default bg-bg-subtle px-4 py-3.5 text-left outline-none focus-visible:shadow-focus"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-primary-soft">
            <LifeBuoy size={18} className="text-brand-primary" aria-hidden />
          </span>
          <span className="flex min-w-px flex-1 flex-col gap-0.5 whitespace-nowrap">
            <span className="text-small-medium text-text-primary">¿No puedes ingresar?</span>
            <span className="text-caption text-text-muted">Reporta el problema a la Mesa de ayuda de TI</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
        </button>

        <div className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="shrink-0 text-accent-leaf" aria-hidden />
          <p className="text-caption whitespace-nowrap text-text-muted">
            Conexión cifrada · Accesos según perfil de usuario
          </p>
        </div>
      </form>

      <AccessHelpDialog
        key={ayuda.vez}
        motivo={ayuda.motivo}
        usuarioInicial={ayuda.usuario}
        onClose={() => setAyuda((previa) => ({ ...previa, motivo: null }))}
      />
    </>
  );
}
