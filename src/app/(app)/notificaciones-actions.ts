"use server";

import { revalidatePath } from "next/cache";
import { obtenerUsuarioActual } from "@/lib/auth";
import { db } from "@/lib/db";

/** Marca como leídas las notificaciones del usuario (una o todas). */
export async function marcarNotificacionesLeidas(id?: string) {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return;
  await db.notificacion.updateMany({
    where: { usuarioId: usuario.id, leida: false, ...(id ? { id } : {}) },
    data: { leida: true },
  });
  revalidatePath("/", "layout");
}
