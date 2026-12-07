"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auditar } from "@/lib/auth";
import { db } from "@/lib/db";
import { crearTicket } from "@/lib/servicios/tickets";
import { COOKIE_RECORDAR } from "@/lib/supabase/cookies";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type EstadoLogin = { error?: string; usuario?: string };

const ERROR_CREDENCIALES = "Usuario o contraseña incorrectos.";

export async function iniciarSesion(_previo: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const usuario = String(formData.get("usuario") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const recordar = formData.get("recordar") === "on";

  if (!usuario || !password) return { error: "Ingresa tu usuario y contraseña.", usuario };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const registro = await db.usuario.findUnique({ where: { usuario } });

  if (!registro || !registro.activo) {
    await auditar(registro?.id ?? null, "LOGIN_FALLIDO", "usuario", registro?.id, { usuario, ip });
    return { error: ERROR_CREDENCIALES, usuario };
  }

  (await cookies()).set(COOKIE_RECORDAR, recordar ? "1" : "0", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: recordar ? 60 * 60 * 24 * 365 : undefined,
  });

  const supabase = await createSupabaseServerClient({ recordar });
  const { error } = await supabase.auth.signInWithPassword({ email: registro.email, password });

  if (error) {
    await auditar(registro.id, "LOGIN_FALLIDO", "usuario", registro.id, { ip });
    return { error: ERROR_CREDENCIALES, usuario };
  }

  await db.usuario.update({ where: { id: registro.id }, data: { ultimoAcceso: new Date() } });
  await auditar(registro.id, "LOGIN", "usuario", registro.id, { ip });
  redirect("/panel");
}

export async function cerrarSesion() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const authId = data?.claims?.sub;
  if (authId) {
    const usuario = await db.usuario.findUnique({ where: { authId }, select: { id: true } });
    if (usuario) await auditar(usuario.id, "LOGOUT", "usuario", usuario.id);
  }
  await supabase.auth.signOut();
  redirect("/login");
}

export type EstadoAyuda = { mensaje?: string; error?: string };

/**
 * "¿Olvidaste tu contraseña?" / "¿No puedes ingresar?": registra una solicitud de acceso
 * en la Mesa de ayuda a nombre del usuario indicado (una abierta por usuario a la vez).
 */
export async function reportarProblemaDeAcceso(_previo: EstadoAyuda, formData: FormData): Promise<EstadoAyuda> {
  const usuario = String(formData.get("usuario") ?? "").trim().toLowerCase();
  const motivo = formData.get("motivo") === "contrasena" ? "contrasena" : "acceso";
  if (!usuario) return { error: "Escribe tu usuario para que Soporte TI pueda ubicar tu cuenta." };

  const mensajeGenerico =
    motivo === "contrasena"
      ? "Solicitud enviada. Un administrador te contactará para restablecer tu contraseña."
      : "Solicitud enviada a la Mesa de ayuda. Soporte TI se comunicará contigo.";
  const registro = await db.usuario.findUnique({ where: { usuario } });
  // La respuesta es la misma exista o no el usuario, para no revelar qué cuentas existen.
  if (!registro) return { mensaje: mensajeGenerico };

  const abierta = await db.ticket.findFirst({
    where: { solicitanteId: registro.id, categoria: "ACCESO", estado: { notIn: ["RESUELTO", "CERRADO"] } },
  });
  if (abierta) return { mensaje: mensajeGenerico };

  await crearTicket({
    asunto: motivo === "contrasena" ? "Restablecer contraseña" : "No puedo ingresar al sistema",
    descripcion:
      motivo === "contrasena"
        ? `El usuario ${usuario} solicitó restablecer su contraseña desde la pantalla de inicio de sesión.`
        : `El usuario ${usuario} reportó que no puede ingresar al sistema desde la pantalla de inicio de sesión.`,
    tipo: "SOLICITUD",
    categoria: "ACCESO",
    prioridad: "MEDIA",
    canal: "Inicio de sesión",
    solicitanteId: registro.id,
  });
  return { mensaje: mensajeGenerico };
}
