import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Rol } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { urlFotoPerfil } from "@/lib/perfil";
import { nivelDeAcceso, type Modulo, type NivelAcceso } from "@/lib/permisos";
import { ROL_INFO } from "@/lib/roles";
import { MARCA_CAMBIO_CONTRASENA } from "@/lib/seguridad/contrasenas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type UsuarioSesion = {
  id: string;
  nombre: string;
  nombres: string;
  apellidos: string;
  usuario: string;
  email: string;
  rol: Rol;
  rolNombre: string;
  sectorId: string | null;
  /** Foto de perfil, o null para mostrar las iniciales. */
  fotoUrl: string | null;
  /** Cuenta nueva o con contraseña restablecida: debe crear su contraseña antes de usar el sistema. */
  debeCambiarContrasena: boolean;
};

/** Usuario de la sesión actual (una sola consulta por petición), o null si no hay sesión válida. */
export const obtenerUsuarioActual = cache(async (): Promise<UsuarioSesion | null> => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const authId = data?.claims?.sub;
  if (!authId) return null;
  const debeCambiarContrasena = data.claims.app_metadata?.[MARCA_CAMBIO_CONTRASENA] === true;

  const usuario = await db.usuario.findUnique({ where: { authId } });
  if (!usuario || !usuario.activo) return null;

  return {
    id: usuario.id,
    nombre: `${usuario.nombres} ${usuario.apellidos}`,
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    usuario: usuario.usuario,
    email: usuario.email,
    rol: usuario.rol,
    rolNombre: ROL_INFO[usuario.rol].corto,
    sectorId: usuario.sectorId,
    fotoUrl: urlFotoPerfil(usuario),
    debeCambiarContrasena,
  };
});

/** Exige una sesión válida; si el usuario fue desactivado, cierra su sesión. */
export async function requerirUsuario(): Promise<UsuarioSesion> {
  // Las pantallas privadas dependen de la petición (sesión, hora actual): nunca se prerenderizan.
  await connection();
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect("/salir");
  if (usuario.debeCambiarContrasena) redirect("/cambiar-contrasena");
  return usuario;
}

/**
 * Exige acceso al módulo con el nivel indicado. Se usa en páginas y acciones del servidor:
 * los permisos no dependen de ocultar botones.
 */
export async function requerirPermiso(
  modulo: Modulo,
  nivel: Exclude<NivelAcceso, null> = "lectura",
): Promise<UsuarioSesion & { nivel: Exclude<NivelAcceso, null> }> {
  const usuario = await requerirUsuario();
  const acceso = nivelDeAcceso(usuario.rol, modulo);
  if (!acceso || (nivel === "edita" && acceso !== "edita")) redirect("/panel?sin-permiso=1");
  return { ...usuario, nivel: acceso };
}

/** Variante para acciones del servidor: devuelve un error en lugar de redirigir. */
export async function validarPermiso(modulo: Modulo, nivel: Exclude<NivelAcceso, null> = "edita") {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return { ok: false as const, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  if (usuario.debeCambiarContrasena) return { ok: false as const, error: "Primero crea tu nueva contraseña." };
  const acceso = nivelDeAcceso(usuario.rol, modulo);
  if (!acceso || (nivel === "edita" && acceso !== "edita")) {
    return { ok: false as const, error: "Tu perfil no tiene permiso para esta acción." };
  }
  return { ok: true as const, usuario };
}

/** Registra un evento en la tabla de auditoría. */
export async function auditar(
  usuarioId: string | null,
  accion: string,
  entidad: string,
  entidadId?: string,
  detalle?: Record<string, unknown>,
) {
  await db.auditoria.create({
    data: { usuarioId, accion, entidad, entidadId, detalle: detalle as object | undefined },
  });
}
