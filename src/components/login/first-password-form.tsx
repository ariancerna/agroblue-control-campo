"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { establecerContrasena, type EstadoPrimeraContrasena } from "@/app/cambiar-contrasena/actions";
import { MIN_PASSWORD } from "@/lib/usuarios";
import { AccessAlert } from "./access-layout";
import { LoginButton, LoginField, PasswordToggle } from "./login-controls";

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
    <form onSubmit={alEnviar} className="mt-8 flex flex-col gap-5">
      <LoginField
        label="Nueva contraseña"
        name="nueva"
        type={tipo}
        autoComplete="new-password"
        required
        autoFocus
        minLength={MIN_PASSWORD}
        error={error("nueva")}
        hint={`Mínimo ${MIN_PASSWORD} caracteres, con letras y números.`}
        trailing={<PasswordToggle visible={visible} onToggle={() => setVisible((v) => !v)} label="Mostrar contraseñas" />}
      />
      <LoginField
        label="Confirmar contraseña"
        name="confirmacion"
        type={tipo}
        autoComplete="new-password"
        required
        error={error("confirmacion")}
      />
      <LoginButton type="submit" className="mt-1 w-full" disabled={guardando} aria-busy={guardando}>
        {guardando && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
        {guardando ? "Guardando..." : "Guardar y continuar"}
      </LoginButton>
      {estado.error && !estado.campo && <AccessAlert>{estado.error}</AccessAlert>}
    </form>
  );
}
