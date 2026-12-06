"use server";

import { revalidatePath } from "next/cache";
import { obtenerUsuarioActual } from "@/lib/auth";
import { db } from "@/lib/db";
import { puedeEditar } from "@/lib/permisos";

/** La jefatura de campo (o Administración) valida una atención y la da por completada. */
export async function validarAtencion(atencionId: string): Promise<{ ok: boolean; error?: string }> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  const jefatura = usuario.rol === "ADMINISTRADOR" || usuario.rol === "JEFE_CAMPO";
  if (!jefatura || !puedeEditar(usuario.rol, "atenciones")) {
    return { ok: false, error: "Solo la jefatura de campo puede validar atenciones." };
  }

  const actualizada = await db.atencion.updateMany({
    where: { id: atencionId, validadoPorId: null, estado: { notIn: ["BORRADOR", "COMPLETADA"] } },
    data: { estado: "COMPLETADA", validadoPorId: usuario.id, validadoAt: new Date() },
  });
  if (actualizada.count === 0) return { ok: false, error: "La atención ya fue validada o no está disponible." };

  const atencion = await db.atencion.findUnique({ where: { id: atencionId }, select: { codigo: true } });
  await db.auditoria.create({
    data: { usuarioId: usuario.id, accion: "VALIDAR", entidad: "atencion", entidadId: atencion?.codigo },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
