import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/**
 * Límites contra ataques de fuerza bruta. Los intentos se cuentan con la tabla de auditoría,
 * así el límite se respeta aunque la app corra en varias instancias (Vercel).
 */
export const VENTANA_MS = 15 * 60_000;
/** Intentos fallidos seguidos permitidos por usuario antes de bloquearlo un rato. */
export const MAX_FALLOS_USUARIO = 5;
/** Intentos fallidos permitidos desde una misma IP (cualquier usuario), para frenar barridos. */
const MAX_FALLOS_IP = 20;

/** IP del cliente. En Vercel, x-forwarded-for la define su proxy y no la puede falsear el navegador. */
export async function ipDelCliente(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

export type EstadoIntentos = { bloqueadoHasta: Date | null; restantes: number };

/**
 * Estado de los intentos de inicio de sesión para un usuario (exista o no: así no se revela
 * qué cuentas existen) y una IP. Un ingreso correcto o un restablecimiento de contraseña
 * hecho por el administrador vuelven a empezar la cuenta del usuario.
 */
export async function estadoDeIntentos(usuario: string, ip: string | null, usuarioId?: string): Promise<EstadoIntentos> {
  const ahora = Date.now();
  const desde = new Date(ahora - VENTANA_MS);

  let inicio = desde;
  if (usuarioId) {
    const reinicio = await db.auditoria.findFirst({
      where: { entidad: "usuario", entidadId: usuarioId, accion: { in: ["LOGIN", "RESTABLECER_CONTRASENA"] }, createdAt: { gte: desde } },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (reinicio) inicio = reinicio.createdAt;
  }

  const [fallosUsuario, fallosIp] = await Promise.all([
    db.auditoria.findMany({
      where: { accion: "LOGIN_FALLIDO", createdAt: { gt: inicio }, detalle: { path: ["usuario"], equals: usuario } },
      orderBy: { createdAt: "desc" },
      take: MAX_FALLOS_USUARIO,
      select: { createdAt: true },
    }),
    ip
      ? db.auditoria.findMany({
          where: { accion: "LOGIN_FALLIDO", createdAt: { gte: desde }, detalle: { path: ["ip"], equals: ip } },
          orderBy: { createdAt: "desc" },
          take: MAX_FALLOS_IP,
          select: { createdAt: true },
        })
      : Promise.resolve([]),
  ]);

  // Ventana deslizante: el bloqueo termina 15 min después del intento que alcanzó el límite.
  const hastaUsuario = fallosUsuario.length >= MAX_FALLOS_USUARIO ? fallosUsuario[MAX_FALLOS_USUARIO - 1].createdAt.getTime() + VENTANA_MS : 0;
  const hastaIp = fallosIp.length >= MAX_FALLOS_IP ? fallosIp[MAX_FALLOS_IP - 1].createdAt.getTime() + VENTANA_MS : 0;
  const hasta = Math.max(hastaUsuario, hastaIp);

  return {
    bloqueadoHasta: hasta > ahora ? new Date(hasta) : null,
    restantes: Math.max(0, MAX_FALLOS_USUARIO - fallosUsuario.length),
  };
}

/** "Espera 12 minutos" a partir de la hora de desbloqueo. */
export function mensajeDeBloqueo(hasta: Date): string {
  const minutos = Math.max(1, Math.ceil((hasta.getTime() - Date.now()) / 60_000));
  return `Demasiados intentos fallidos. Por seguridad, espera ${minutos} ${minutos === 1 ? "minuto" : "minutos"} o pide ayuda a Soporte TI.`;
}

/** Cuántas veces se registró una acción desde una IP en la última hora (límite de uso general). */
export async function usosRecientesPorIp(accion: string, ip: string | null): Promise<number> {
  if (!ip) return 0;
  return db.auditoria.count({
    where: { accion, createdAt: { gte: new Date(Date.now() - 60 * 60_000) }, detalle: { path: ["ip"], equals: ip } },
  });
}
