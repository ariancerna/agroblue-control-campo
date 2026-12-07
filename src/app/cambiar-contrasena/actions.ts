"use server";

import { redirect } from "next/navigation";
import { auditar } from "@/lib/auth";
import { db } from "@/lib/db";
import { problemaDeContrasena } from "@/lib/perfil";
import { MARCA_CAMBIO_CONTRASENA, contrasenaCorrecta } from "@/lib/seguridad/contrasenas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MIN_PASSWORD } from "@/lib/usuarios";

export type EstadoPrimeraContrasena = { error?: string; campo?: "nueva" | "confirmacion" };

/** Primer ingreso (o tras un restablecimiento): reemplaza la contraseña temporal por una propia. */
export async function establecerContrasena(
  _previo: EstadoPrimeraContrasena,
  formData: FormData,
): Promise<EstadoPrimeraContrasena> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  if (claims.app_metadata?.[MARCA_CAMBIO_CONTRASENA] !== true) redirect("/panel");

  const usuario = await db.usuario.findUnique({ where: { authId: claims.sub } });
  if (!usuario || !usuario.activo) redirect("/salir");

  const nueva = String(formData.get("nueva") ?? "");
  const confirmacion = String(formData.get("confirmacion") ?? "");
  const problema = problemaDeContrasena(nueva, MIN_PASSWORD);
  if (problema) return { error: problema, campo: "nueva" };
  if (nueva !== confirmacion) return { error: "Las contraseñas no coinciden.", campo: "confirmacion" };
  // La temporal la conoce también quien la entregó: no sirve como contraseña definitiva.
  if (await contrasenaCorrecta(usuario.email, nueva)) {
    return { error: "Debe ser distinta de la contraseña temporal.", campo: "nueva" };
  }

  const { error } = await createSupabaseAdminClient().auth.admin.updateUserById(claims.sub, {
    password: nueva,
    app_metadata: { [MARCA_CAMBIO_CONTRASENA]: false },
  });
  if (error) return { error: "No se pudo guardar la contraseña. Prueba con otra más segura.", campo: "nueva" };

  // Sesión nueva con la contraseña recién creada: ya no lleva la marca de cambio pendiente.
  await supabase.auth.signInWithPassword({ email: usuario.email, password: nueva });
  await auditar(usuario.id, "CAMBIAR_CONTRASENA", "usuario", usuario.id, { primerIngreso: true });
  redirect("/panel");
}
