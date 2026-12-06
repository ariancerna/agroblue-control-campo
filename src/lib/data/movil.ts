import "server-only";
import type { UsuarioSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { aFechaDb, desdeHoraDb, hoyIso } from "@/lib/fechas";
import { estadoAtencion } from "@/lib/status";

export type AtencionMovil = {
  codigo: string;
  tipo: string;
  meta: string;
  porSincronizar: boolean;
  estado: { label: string; tone: (typeof estadoAtencion)[keyof typeof estadoAtencion]["tone"] };
};

/** Inicio de la app móvil: lo registrado hoy por el usuario o a su cargo. */
export async function inicioMovil(usuario: UsuarioSesion) {
  const hoy = aFechaDb(hoyIso());
  const mias = { OR: [{ registradoPorId: usuario.id }, { responsableId: usuario.id }] };

  const [atenciones, lineasInsumos, sector] = await Promise.all([
    db.atencion.findMany({
      where: { fecha: hoy, estado: { not: "BORRADOR" }, ...mias },
      include: { tipo: { select: { nombre: true } }, lote: { select: { codigo: true, sector: { select: { nombre: true } } } } },
      orderBy: { horaInicio: "desc" },
    }),
    db.consumoDetalle.count({ where: { consumo: { fecha: hoy, registradoPorId: usuario.id } } }),
    usuario.sectorId ? db.sector.findUnique({ where: { id: usuario.sectorId }, select: { nombre: true } }) : null,
  ]);

  const lista: AtencionMovil[] = atenciones.map((a) => ({
    codigo: a.codigo,
    tipo: a.tipo.nombre,
    meta: `${a.lote.sector.nombre} · ${a.lote.codigo} · ${desdeHoraDb(a.horaInicio)}`,
    porSincronizar: a.creadoOffline && !a.sincronizadoAt,
    estado: estadoAtencion[a.estado],
  }));

  return {
    sector: sector?.nombre ?? null,
    resumen: {
      atenciones: lista.length,
      insumos: lineasInsumos,
      pendientes: atenciones.filter((a) => a.estado === "PENDIENTE" || (a.creadoOffline && !a.sincronizadoAt)).length,
    },
    atenciones: lista,
  };
}
