"use server";

import { revalidatePath } from "next/cache";
import type { Rol } from "@/generated/prisma/enums";
import { auditar, validarPermiso, type UsuarioSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES } from "@/lib/permisos";
import { MARCA_CAMBIO_CONTRASENA } from "@/lib/seguridad/contrasenas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { MIN_PASSWORD, type DatosUsuario } from "@/lib/usuarios";

type Resultado = { ok: boolean; error?: string };

/** Duración del bloqueo en Supabase Auth para una cuenta desactivada (~100 años). */
const BLOQUEO = "876000h";

function normalizar(d: DatosUsuario): DatosUsuario {
  return {
    nombres: d.nombres.trim().replace(/\s+/g, " "),
    apellidos: d.apellidos.trim().replace(/\s+/g, " "),
    usuario: d.usuario.trim().toLowerCase(),
    email: d.email.trim().toLowerCase(),
    rol: d.rol,
    sectorId: d.rol === "SUPERVISOR" && d.sectorId ? d.sectorId : null,
  };
}

function validar(d: DatosUsuario): string | null {
  if (d.nombres.length < 2 || d.nombres.length > 60) return "Escribe los nombres (2 a 60 caracteres).";
  if (d.apellidos.length < 2 || d.apellidos.length > 60) return "Escribe los apellidos (2 a 60 caracteres).";
  if (!/^[a-z0-9._]{3,30}$/.test(d.usuario)) return "El usuario debe tener de 3 a 30 caracteres: letras minúsculas, números, punto o guion bajo.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) || d.email.length > 120) return "Escribe un correo válido.";
  if (!ROLES.includes(d.rol)) return "Elige un rol válido.";
  return null;
}

/** Soporte TI administra cuentas, pero no puede crear ni modificar administradores. */
function puedeGestionarRol(actual: UsuarioSesion, rol: Rol) {
  return actual.rol === "ADMINISTRADOR" || rol !== "ADMINISTRADOR";
}

async function datosDuplicados(d: DatosUsuario, excluirId?: string) {
  const existente = await db.usuario.findFirst({
    where: { OR: [{ usuario: d.usuario }, { email: d.email }], NOT: excluirId ? { id: excluirId } : undefined },
    select: { usuario: true },
  });
  if (!existente) return null;
  return existente.usuario === d.usuario ? "Ese nombre de usuario ya está en uso." : "Ese correo ya está registrado.";
}

async function sectorValido(sectorId: string | null) {
  if (!sectorId) return true;
  return (await db.sector.count({ where: { id: sectorId } })) === 1;
}

export async function crearUsuario(entrada: DatosUsuario & { password: string }): Promise<Resultado> {
  const permiso = await validarPermiso("usuarios", "edita");
  if (!permiso.ok) return permiso;
  const actual = permiso.usuario;

  const d = normalizar(entrada);
  const error = validar(d);
  if (error) return { ok: false, error };
  if (entrada.password.length < MIN_PASSWORD) return { ok: false, error: `La contraseña temporal debe tener al menos ${MIN_PASSWORD} caracteres.` };
  if (!puedeGestionarRol(actual, d.rol)) return { ok: false, error: "Solo un administrador puede crear otro administrador." };
  if (!(await sectorValido(d.sectorId))) return { ok: false, error: "El sector elegido no existe." };
  const duplicado = await datosDuplicados(d);
  if (duplicado) return { ok: false, error: duplicado };

  const supabase = createSupabaseAdminClient();
  const { data, error: errorAuth } = await supabase.auth.admin.createUser({
    email: d.email,
    password: entrada.password,
    email_confirm: true,
    user_metadata: { usuario: d.usuario },
    // La contraseña la eligió el administrador: la persona debe cambiarla en su primer ingreso.
    app_metadata: { [MARCA_CAMBIO_CONTRASENA]: true },
  });
  if (errorAuth || !data.user) {
    return { ok: false, error: errorAuth?.code === "email_exists" ? "Ese correo ya está registrado." : "No se pudo crear la cuenta de acceso." };
  }

  try {
    const creado = await db.usuario.create({ data: { ...d, authId: data.user.id } });
    await auditar(actual.id, "CREAR", "usuario", creado.id, { usuario: d.usuario, rol: d.rol });
  } catch {
    // Sin registro en la tabla, la cuenta de acceso no debe quedar huérfana.
    await supabase.auth.admin.deleteUser(data.user.id);
    return { ok: false, error: "No se pudo registrar el usuario. Intenta de nuevo." };
  }

  revalidatePath("/usuarios");
  return { ok: true };
}

export async function editarUsuario(id: string, entrada: DatosUsuario): Promise<Resultado> {
  const permiso = await validarPermiso("usuarios", "edita");
  if (!permiso.ok) return permiso;
  const actual = permiso.usuario;

  const previo = await db.usuario.findUnique({ where: { id } });
  if (!previo) return { ok: false, error: "El usuario no existe." };

  const d = normalizar(entrada);
  const error = validar(d);
  if (error) return { ok: false, error };
  if (!puedeGestionarRol(actual, previo.rol) || !puedeGestionarRol(actual, d.rol)) {
    return { ok: false, error: "Solo un administrador puede modificar administradores." };
  }
  if (id === actual.id && d.rol !== previo.rol) return { ok: false, error: "No puedes cambiar tu propio rol." };
  if (!(await sectorValido(d.sectorId))) return { ok: false, error: "El sector elegido no existe." };
  const duplicado = await datosDuplicados(d, id);
  if (duplicado) return { ok: false, error: duplicado };

  if (d.email !== previo.email && previo.authId) {
    const { error: errorAuth } = await createSupabaseAdminClient().auth.admin.updateUserById(previo.authId, {
      email: d.email,
      email_confirm: true,
    });
    if (errorAuth) return { ok: false, error: "No se pudo actualizar el correo de acceso." };
  }

  await db.usuario.update({ where: { id }, data: d });

  const cambios = (Object.keys(d) as (keyof DatosUsuario)[]).filter((k) => d[k] !== previo[k]);
  await auditar(actual.id, "EDITAR", "usuario", id, { usuario: d.usuario, cambios });

  revalidatePath("/usuarios");
  return { ok: true };
}

export async function cambiarEstadoUsuario(id: string, activo: boolean): Promise<Resultado> {
  const permiso = await validarPermiso("usuarios", "edita");
  if (!permiso.ok) return permiso;
  const actual = permiso.usuario;

  if (id === actual.id) return { ok: false, error: "No puedes desactivar tu propia cuenta." };
  const usuario = await db.usuario.findUnique({ where: { id } });
  if (!usuario) return { ok: false, error: "El usuario no existe." };
  if (!puedeGestionarRol(actual, usuario.rol)) return { ok: false, error: "Solo un administrador puede modificar administradores." };
  if (usuario.activo === activo) return { ok: true };

  if (usuario.authId) {
    const { error } = await createSupabaseAdminClient().auth.admin.updateUserById(usuario.authId, {
      ban_duration: activo ? "none" : BLOQUEO,
    });
    if (error) return { ok: false, error: "No se pudo actualizar la cuenta de acceso." };
  }

  await db.usuario.update({ where: { id }, data: { activo } });
  await auditar(actual.id, activo ? "ACTIVAR" : "DESACTIVAR", "usuario", id, { usuario: usuario.usuario });

  revalidatePath("/usuarios");
  return { ok: true };
}

export async function restablecerContrasena(id: string, password: string): Promise<Resultado> {
  const permiso = await validarPermiso("usuarios", "edita");
  if (!permiso.ok) return permiso;
  const actual = permiso.usuario;

  if (password.length < MIN_PASSWORD) return { ok: false, error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` };
  const usuario = await db.usuario.findUnique({ where: { id } });
  if (!usuario?.authId) return { ok: false, error: "El usuario no tiene una cuenta de acceso." };
  if (!puedeGestionarRol(actual, usuario.rol)) return { ok: false, error: "Solo un administrador puede modificar administradores." };

  const { error } = await createSupabaseAdminClient().auth.admin.updateUserById(usuario.authId, {
    password,
    app_metadata: { [MARCA_CAMBIO_CONTRASENA]: true },
  });
  if (error) return { ok: false, error: "No se pudo cambiar la contraseña. Prueba con otra más segura." };

  await auditar(actual.id, "RESTABLECER_CONTRASENA", "usuario", id, { usuario: usuario.usuario });
  return { ok: true };
}
