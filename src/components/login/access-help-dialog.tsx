"use client";

import { useActionState } from "react";
import { CircleCheck, KeyRound, LifeBuoy } from "lucide-react";
import { reportarProblemaDeAcceso, type EstadoAyuda } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";

export type MotivoAyuda = "contrasena" | "acceso";

const TEXTOS: Record<MotivoAyuda, { titulo: string; descripcion: string; aviso: string; detalle: string }> = {
  contrasena: {
    titulo: "¿Olvidaste tu contraseña?",
    descripcion: "Las contraseñas las restablece un administrador.",
    aviso: "Por seguridad, la contraseña no se cambia desde aquí",
    detalle:
      "Envía la solicitud y un administrador te contactará para darte una contraseña temporal. Al ingresar, el sistema te pedirá crear una nueva.",
  },
  acceso: {
    titulo: "¿No puedes ingresar?",
    descripcion: "Reporta el problema a la Mesa de ayuda de TI.",
    aviso: "Soporte TI revisará tu cuenta",
    detalle:
      "Si tu usuario está bloqueado o no reconoce tus datos, envía la solicitud y Soporte TI se comunicará contigo.",
  },
};

/** Solicitud de ayuda desde el inicio de sesión: crea un ticket de acceso a nombre del usuario. */
export function AccessHelpDialog({
  motivo,
  usuarioInicial,
  onClose,
}: {
  motivo: MotivoAyuda | null;
  usuarioInicial: string;
  onClose: () => void;
}) {
  const [estado, enviar, enviando] = useActionState<EstadoAyuda, FormData>(reportarProblemaDeAcceso, {});
  const textos = TEXTOS[motivo ?? "acceso"];
  const Icono = motivo === "contrasena" ? KeyRound : LifeBuoy;

  return (
    <Dialog
      open={motivo !== null}
      onClose={onClose}
      title={textos.titulo}
      description={textos.descripcion}
      footer={
        estado.mensaje ? (
          <Button onClick={onClose}>Entendido</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" form="form-ayuda-acceso" disabled={enviando}>
              {enviando ? "Enviando…" : "Enviar solicitud"}
            </Button>
          </>
        )
      }
    >
      {estado.mensaje ? (
        <div role="status" className="flex items-start gap-3">
          <CircleCheck size={20} className="shrink-0 text-accent-leaf" aria-hidden />
          <p className="text-small-regular text-text-secondary">{estado.mensaje}</p>
        </div>
      ) : (
        <form id="form-ayuda-acceso" action={enviar} className="flex flex-col gap-4">
          <Callout icon={Icono} title={textos.aviso} description={textos.detalle} />
          <input type="hidden" name="motivo" value={motivo ?? "acceso"} />
          <Field
            label="Usuario"
            name="usuario"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
            defaultValue={usuarioInicial}
            error={Boolean(estado.error)}
            helper={estado.error ?? "El usuario con el que ingresas al sistema."}
          />
        </form>
      )}
    </Dialog>
  );
}
