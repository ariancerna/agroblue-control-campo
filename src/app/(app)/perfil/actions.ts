"use server";

import { revalidatePath } from "next/cache";
import { auditar, obtenerUsuarioActual } from "@/lib/auth";
import { db } from "@/lib/db";
import { MAX_BYTES_FOTO, problemaDeContrasena } from "@/lib/perfil";
import { MARCA_CAMBIO_CONTRASENA, contrasenaCorrecta } from "@/lib/seguridad/contrasenas";
import { BUCKET_EVIDENCIAS, createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MIN_PASSWORD } from "@/lib/usuarios";

type Resultado = { ok: boolean; error?: string };
const SESION_VENCIDA = "Tu sesión expiró. Vuelve a iniciar sesión.";

// ---------------------------------------------------------------------
//  Foto de perfil
// ---------------------------------------------------------------------

/** Recibe la foto ya recortada y reducida en el navegador (JPG cuadrado). */
export async function subirFotoPerfil(formData: FormData): Promise<Resultado> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return { ok: false, error: SESION_VENCIDA };

  const foto = formData.get("foto");
  if (!(foto instanceof File) || foto.type !== "image/jpeg") return { ok: false, error: "Elige una imagen JPG o PNG." };
  if (foto.size > MAX_BYTES_FOTO) return { ok: false, error: "La imagen es demasiado pesada." };

  const storage = createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS);
  const ruta = `perfiles/${usuario.id}/${Date.now()}.jpg`;
  const { error } = await storage.upload(ruta, foto, { contentType: "image/jpeg", upsert: false });
  if (error) return { ok: false, error: "No se pudo guardar la foto. Inténtalo de nuevo." };

  const anterior = await db.usuario.findUnique({ where: { id: usuario.id }, select: { fotoPath: true } });
  await db.usuario.update({ where: { id: usuario.id }, data: { fotoPath: ruta } });
  if (anterior?.fotoPath) await storage.remove([anterior.fotoPath]);

  await auditar(usuario.id, "EDITAR", "usuario", usuario.id, { campo: "foto" });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function quitarFotoPerfil(): Promise<Resultado> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return { ok: false, error: SESION_VENCIDA };

  const registro = await db.usuario.findUnique({ where: { id: usuario.id }, select: { fotoPath: true } });
  if (!registro?.fotoPath) return { ok: true };

  await db.usuario.update({ where: { id: usuario.id }, data: { fotoPath: null } });
  await createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS).remove([registro.fotoPath]);

  await auditar(usuario.id, "EDITAR", "usuario", usuario.id, { campo: "foto", quitada: true });
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------------------------------------------------------------------
//  Contraseña
// ---------------------------------------------------------------------

export type EstadoContrasena = {
  ok?: boolean;
  error?: string;
  campo?: "actual" | "nueva" | "confirmacion";
};

export async function cambiarContrasena(_previo: EstadoContrasena, formData: FormData): Promise<EstadoContrasena> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return { error: SESION_VENCIDA };

  const actual = String(formData.get("actual") ?? "");
  const nueva = String(formData.get("nueva") ?? "");
  const confirmacion = String(formData.get("confirmacion") ?? "");

  if (!actual) return { error: "Escribe tu contraseña actual.", campo: "actual" };
  const problema = problemaDeContrasena(nueva, MIN_PASSWORD);
  if (problema) return { error: problema, campo: "nueva" };
  if (nueva === actual) return { error: "La nueva contraseña debe ser distinta de la actual.", campo: "nueva" };
  if (nueva !== confirmacion) return { error: "Las contraseñas no coinciden.", campo: "confirmacion" };

  const registro = await db.usuario.findUnique({ where: { id: usuario.id }, select: { authId: true } });
  if (!registro?.authId) return { error: "Tu cuenta no tiene acceso configurado. Contacta a Soporte TI." };

  if (!(await contrasenaCorrecta(usuario.email, actual))) {
    await auditar(usuario.id, "CAMBIO_CONTRASENA_FALLIDO", "usuario", usuario.id);
    return { error: "La contraseña actual no es correcta.", campo: "actual" };
  }

  const { error } = await createSupabaseAdminClient().auth.admin.updateUserById(registro.authId, {
    password: nueva,
    app_metadata: { [MARCA_CAMBIO_CONTRASENA]: false },
  });
  if (error) return { error: "No se pudo cambiar la contraseña. Prueba con otra más segura.", campo: "nueva" };

  // Este equipo sigue con una sesión nueva; si alguien más conocía la contraseña anterior,
  // pierde su sesión en los otros equipos.
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signInWithPassword({ email: usuario.email, password: nueva });
  await supabase.auth.signOut({ scope: "others" });
  await auditar(usuario.id, "CAMBIAR_CONTRASENA", "usuario", usuario.id);
  return { ok: true };
}
