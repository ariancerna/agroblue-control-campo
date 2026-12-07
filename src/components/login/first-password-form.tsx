"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { establecerContrasena, type EstadoPrimeraContrasena } from "@/app/cambiar-contrasena/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { MIN_PASSWORD } from "@/lib/usuarios";

export function FirstPasswordForm() {
  const [estado, enviar, guardando] = useActionState<EstadoPrimeraContrasena, FormData>(establecerContrasena, {});
  const [visible, setVisible] = useState(false);
  const tipo = visible ? "text" : "password";
  const error = (campo: EstadoPrimeraContrasena["campo"]) => (estado.campo === campo ? estado.error : undefined);

  // Envío manual: si hay un error, los campos no se vacían.
  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => enviar(datos));
  }

  return (
    <form onSubmit={alEnviar} className="flex w-full flex-col gap-5">
      <Field
        label="Nueva contraseña"
        name="nueva"
        inputType={tipo}
        autoComplete="new-password"
        required
        autoFocus
        minLength={MIN_PASSWORD}
        error={Boolean(error("nueva"))}
        helper={error("nueva") ?? `Mínimo ${MIN_PASSWORD} caracteres, con letras y números.`}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Ocultar contraseñas" : "Mostrar contraseñas"}
            className="shrink-0 cursor-pointer text-text-muted outline-none"
          >
            {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        }
      />
      <Field
        label="Confirmar contraseña"
        name="confirmacion"
        inputType={tipo}
        autoComplete="new-password"
        required
        error={Boolean(error("confirmacion"))}
        helper={error("confirmacion")}
      />
      {estado.error && !estado.campo && <p className="text-caption text-status-danger">{estado.error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={guardando}>
        {guardando ? "Guardando…" : "Guardar y continuar"}
      </Button>
    </form>
  );
}
