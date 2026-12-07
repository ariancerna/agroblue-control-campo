"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auditar } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  MAX_FALLOS_USUARIO,
  VENTANA_MS,
  estadoDeIntentos,
  ipDelCliente,
  mensajeDeBloqueo,
  usosRecientesPorIp,
} from "@/lib/seguridad/intentos";
import { crearTicket } from "@/lib/servicios/tickets";
import { COOKIE_RECORDAR } from "@/lib/supabase/cookies";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type EstadoLogin = { error?: string; usuario?: string };

const ERROR_CREDENCIALES = "Usuario o contraseña incorrectos.";

export async function iniciarSesion(_previo: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const usuario = String(formData.get("usuario") ?? "").trim().toLowerCase().slice(0, 64);
  const password = String(formData.get("password") ?? "");
  const recordar = formData.get("recordar") === "on";

  if (!usuario || !password) return { error: "Ingresa tu usuario y contraseña.", usuario };

  const ip = await ipDelCliente();
  const registro = await db.usuario.findUnique({ where: { usuario } });

  // El límite se revisa antes de probar la contraseña: bloqueado, ni siquiera se consulta.
  const intentos = await estadoDeIntentos(usuario, ip, registro?.id);
  if (intentos.bloqueadoHasta) return { error: mensajeDeBloqueo(intentos.bloqueadoHasta), usuario };

  async function fallido(): Promise<EstadoLogin> {
    await auditar(registro?.id ?? null, "LOGIN_FALLIDO", "usuario", registro?.id, { usuario, ip });
    const restantes = intentos.restantes - 1;
    if (restantes <= 0) {
      if (registro) await avisarBloqueo(registro.usuario);
      return { error: mensajeDeBloqueo(new Date(Date.now() + VENTANA_MS)), usuario };
    }
    // Mismo mensaje exista o no la cuenta, para no revelar qué usuarios existen.
    const aviso = restantes <= 2 ? ` Te ${restantes === 1 ? "queda 1 intento" : `quedan ${restantes} intentos`}.` : "";
    return { error: ERROR_CREDENCIALES + aviso, usuario };
  }

  if (!registro || !registro.activo) return fallido();

  (await cookies()).set(COOKIE_RECORDAR, recordar ? "1" : "0", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: recordar ? 60 * 60 * 24 * 365 : undefined,
  });

  const supabase = await createSupabaseServerClient({ recordar });
  const { data, error } = await supabase.auth.signInWithPassword({ email: registro.email, password });
  if (error) return fallido();

  await db.usuario.update({ where: { id: registro.id }, data: { ultimoAcceso: new Date() } });
  await auditar(registro.id, "LOGIN", "usuario", registro.id, { ip });
  // Cuenta nueva o contraseña restablecida por el administrador: primero debe crear la suya.
  redirect(data.user.app_metadata?.debe_cambiar_contrasena ? "/cambiar-contrasena" : "/panel");
}

/** Avisa a Administración y Soporte TI cuando una cuenta se bloquea por intentos fallidos. */
async function avisarBloqueo(usuario: string) {
  const responsables = await db.usuario.findMany({
    where: { activo: true, rol: { in: ["ADMINISTRADOR", "SOPORTE_TI"] } },
    select: { id: true },
  });
  if (!responsables.length) return;
  await db.notificacion.createMany({
    data: responsables.map((r) => ({
      usuarioId: r.id,
      tipo: "SISTEMA" as const,
      titulo: `Cuenta bloqueada: ${usuario}`,
      mensaje: `${MAX_FALLOS_USUARIO} intentos fallidos de inicio de sesión. Se desbloquea sola en 15 min o al restablecer su contraseña.`,
      enlace: "/usuarios",
    })),
  });
}

export async function cerrarSesion() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const authId = data?.claims?.sub;
  if (authId) {
    const usuario = await db.usuario.findUnique({ where: { authId }, select: { id: true } });
    if (usuario) await auditar(usuario.id, "LOGOUT", "usuario", usuario.id);
  }
  // Solo este equipo: cerrar sesión aquí no debe sacar al usuario de sus otros dispositivos.
  await supabase.auth.signOut({ scope: "local" });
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

  // Límite por IP para que nadie llene la Mesa de ayuda de solicitudes.
  const ip = await ipDelCliente();
  if ((await usosRecientesPorIp("SOLICITUD_ACCESO", ip)) >= 5) {
    return { error: "Ya enviaste varias solicitudes. Espera un momento antes de intentarlo de nuevo." };
  }

  const mensajeGenerico =
    motivo === "contrasena"
      ? "Solicitud enviada. Un administrador te contactará para restablecer tu contraseña."
      : "Solicitud enviada a la Mesa de ayuda. Soporte TI se comunicará contigo.";
  const registro = await db.usuario.findUnique({ where: { usuario: usuario.slice(0, 64) } });
  await auditar(registro?.id ?? null, "SOLICITUD_ACCESO", "usuario", registro?.id, { usuario: usuario.slice(0, 64), ip });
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
