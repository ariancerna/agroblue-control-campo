"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { crearUsuario, editarUsuario } from "@/app/(app)/usuarios/actions";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { PasswordTools } from "./password-tools";
import type { Rol } from "@/generated/prisma/enums";
import { ROLES } from "@/lib/permisos";
import { ROL_INFO } from "@/lib/roles";
import { DOMINIO_CORREO, MIN_PASSWORD, type DatosUsuario } from "@/lib/usuarios";

export type Sector = { id: string; nombre: string };

type UserFormDialogProps = {
  open: boolean;
  onClose: () => void;
  sectores: Sector[];
  /** Roles que el usuario actual puede asignar. */
  roles: Rol[];
  /** Sin usuario = alta; con usuario = edición. */
  usuario?: DatosUsuario & { id: string; esActual: boolean };
};

const VACIO: DatosUsuario = { nombres: "", apellidos: "", usuario: "", email: "", rol: "SUPERVISOR", sectorId: null };

/** Sugerencia de usuario: inicial del nombre + primer apellido, sin tildes ("María Torres" → "mtorres"). */
function sugerirUsuario(nombres: string, apellidos: string) {
  const limpiar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  const inicial = limpiar(nombres.trim().split(/\s+/)[0] ?? "").charAt(0);
  const apellido = limpiar(apellidos.trim().split(/\s+/)[0] ?? "");
  return inicial && apellido ? `${inicial}${apellido}` : "";
}

export function UserFormDialog(props: UserFormDialogProps) {
  // Se vuelve a montar al abrir para empezar siempre con los datos actuales.
  return props.open ? <Formulario {...props} /> : null;
}

function Formulario({ open, onClose, sectores, roles, usuario }: UserFormDialogProps) {
  const router = useRouter();
  const editando = Boolean(usuario);
  const [datos, setDatos] = useState<DatosUsuario>(usuario ?? VACIO);
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [usuarioManual, setUsuarioManual] = useState(editando);
  const [correoManual, setCorreoManual] = useState(editando);
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  const cambiar = (cambios: Partial<DatosUsuario>) => {
    setDatos((previo) => {
      const d = { ...previo, ...cambios };
      if (!usuarioManual && ("nombres" in cambios || "apellidos" in cambios)) d.usuario = sugerirUsuario(d.nombres, d.apellidos);
      if (!correoManual && d.usuario !== previo.usuario) d.email = d.usuario ? `${d.usuario}@${DOMINIO_CORREO}` : "";
      return d;
    });
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const r = usuario ? await editarUsuario(usuario.id, datos) : await crearUsuario({ ...datos, password });
      if (!r.ok) return setError(r.error ?? "No se pudo guardar el usuario.");
      if (usuario) toast.success("Cambios guardados", `${datos.nombres} ${datos.apellidos}`);
      else toast.success("Usuario creado", `${datos.usuario} ya puede ingresar. Al entrar, el sistema le pedirá crear su propia contraseña.`);
      onClose();
      router.refresh();
    });
  };

  const rolesDisponibles = usuario && !roles.includes(usuario.rol) ? [usuario.rol, ...roles] : roles;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editando ? "Editar usuario" : "Nuevo usuario"}
      description={editando ? "Actualiza los datos y el rol de acceso." : "La persona ingresará con la contraseña temporal y deberá cambiarla en su primer ingreso."}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-usuario" disabled={guardando}>
            {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Crear usuario"}
          </Button>
        </>
      }
    >
      <form id="form-usuario" onSubmit={guardar} className="flex flex-col gap-4" aria-busy={guardando}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombres *" value={datos.nombres} maxLength={60} required autoFocus onChange={(e) => cambiar({ nombres: e.target.value })} />
          <Field label="Apellidos *" value={datos.apellidos} maxLength={60} required onChange={(e) => cambiar({ apellidos: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Usuario *"
            value={datos.usuario}
            maxLength={30}
            required
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => {
              setUsuarioManual(true);
              cambiar({ usuario: e.target.value.toLowerCase().replace(/\s/g, "") });
            }}
          />
          <Field
            label="Correo *"
            inputType="email"
            value={datos.email}
            maxLength={120}
            required
            onChange={(e) => {
              setCorreoManual(true);
              cambiar({ email: e.target.value });
            }}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            type="select"
            label="Rol *"
            value={datos.rol}
            disabled={usuario?.esActual}
            helper={usuario?.esActual ? "No puedes cambiar tu propio rol." : undefined}
            onChange={(e) => cambiar({ rol: e.target.value as Rol })}
          >
            {ROLES.filter((r) => rolesDisponibles.includes(r)).map((r) => (
              <option key={r} value={r}>
                {ROL_INFO[r].nombre}
              </option>
            ))}
          </Field>
          {datos.rol === "SUPERVISOR" && (
            <Field type="select" label="Sector asignado" value={datos.sectorId ?? ""} onChange={(e) => cambiar({ sectorId: e.target.value || null })}>
              <option value="">Sin sector</option>
              {sectores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </Field>
          )}
        </div>
        {!editando && (
          <Field
            label="Contraseña temporal *"
            inputType={verPassword ? "text" : "password"}
            value={password}
            minLength={MIN_PASSWORD}
            maxLength={72}
            required
            autoComplete="new-password"
            helper={`Mínimo ${MIN_PASSWORD} caracteres. Compártela de forma segura con la persona.`}
            onChange={(e) => setPassword(e.target.value)}
            trailing={
              <button
                type="button"
                onClick={() => setVerPassword((v) => !v)}
                aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="flex shrink-0 cursor-pointer rounded-[4px] text-text-muted outline-none focus-visible:shadow-focus"
              >
                {verPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            }
          />
        )}
        {!editando && (
          <PasswordTools
            valor={password}
            onGenerar={(generada) => {
              setPassword(generada);
              setVerPassword(true);
            }}
          />
        )}
        {error && (
          <p role="alert" className="text-caption text-status-danger">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
