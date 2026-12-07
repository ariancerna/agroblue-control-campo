"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cambiarContrasena, type EstadoContrasena } from "@/app/(app)/perfil/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { MIN_PASSWORD } from "@/lib/usuarios";

export function PasswordForm() {
  const [estado, setEstado] = useState<EstadoContrasena>({});
  const [enviando, iniciar] = useTransition();
  const [visible, setVisible] = useState(false);

  const ojo = (
    <button
      type="button"
      onClick={() => setVisible((v) => !v)}
      aria-label={visible ? "Ocultar contraseñas" : "Mostrar contraseñas"}
      className="shrink-0 cursor-pointer text-text-muted outline-none"
    >
      {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
    </button>
  );
  const tipo = visible ? "text" : "password";
  // Se envía a mano para que un error no vacíe los campos (el envío nativo de React los limpia).
  // El aviso se lanza aquí y no desde el estado: al renovarse la sesión, la pantalla se vuelve a dibujar.
  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const datos = new FormData(formulario);
    iniciar(async () => {
      const r = await cambiarContrasena({}, datos);
      setEstado(r);
      if (!r.ok) return;
      formulario.reset();
      toast.success("Contraseña actualizada", "Tus sesiones en otros equipos se cerrarán.");
    });
  }

  const error = (campo: EstadoContrasena["campo"]) => (estado.campo === campo ? estado.error : undefined);

  return (
    <form onSubmit={alEnviar} className="flex w-full flex-col gap-4">
      <Field
        label="Contraseña actual"
        name="actual"
        inputType={tipo}
        autoComplete="current-password"
        required
        trailing={ojo}
        error={Boolean(error("actual"))}
        helper={error("actual")}
      />
      <Field
        label="Nueva contraseña"
        name="nueva"
        inputType={tipo}
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD}
        error={Boolean(error("nueva"))}
        helper={error("nueva") ?? `Mínimo ${MIN_PASSWORD} caracteres, con letras y números.`}
      />
      <Field
        label="Confirmar nueva contraseña"
        name="confirmacion"
        inputType={tipo}
        autoComplete="new-password"
        required
        error={Boolean(error("confirmacion"))}
        helper={error("confirmacion")}
      />
      {estado.error && !estado.campo && <p className="text-caption text-status-danger">{estado.error}</p>}
      <Button type="submit" className="self-start" disabled={enviando}>
        {enviando ? "Actualizando…" : "Actualizar contraseña"}
      </Button>
    </form>
  );
}
