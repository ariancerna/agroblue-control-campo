import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Rol } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { fechaRelativa, partesLocales } from "@/lib/fechas";
import { urlFotoPerfil } from "@/lib/perfil";
import { ROLES } from "@/lib/permisos";
import type { FiltrosUsuarios, PestanaUsuarios } from "@/lib/usuarios";

export type { FiltrosUsuarios, PestanaUsuarios } from "@/lib/usuarios";

export type FilaUsuario = {
  id: string;
  nombre: string;
  foto: string | null;
  nombres: string;
  apellidos: string;
  usuario: string;
  email: string;
  rol: Rol;
  sectorId: string | null;
  sector: string | null;
  activo: boolean;
  acceso: string;
  esActual: boolean;
};

export type EventoAcceso = {
  id: string;
  usuario: string;
  accion: "LOGIN" | "LOGIN_FALLIDO" | "LOGOUT";
  fecha: string;
  hora: string;
  ip: string | null;
};

const PESTANAS: PestanaUsuarios[] = ["todos", "activos", "inactivos"];

export function leerFiltrosUsuarios(params: Record<string, string | string[] | undefined>): FiltrosUsuarios {
  const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const estado = uno(params.estado) as PestanaUsuarios;
  return { pestana: PESTANAS.includes(estado) ? estado : "todos", q: uno(params.q).trim().slice(0, 60) };
}

const filtroPestana: Record<PestanaUsuarios, Prisma.UsuarioWhereInput> = {
  todos: {},
  activos: { activo: true },
  inactivos: { activo: false },
};

export async function obtenerUsuarios(f: FiltrosUsuarios, actualId: string) {
  const busqueda: Prisma.UsuarioWhereInput = f.q
    ? {
        OR: [
          { nombres: { contains: f.q, mode: "insensitive" } },
          { apellidos: { contains: f.q, mode: "insensitive" } },
          { usuario: { contains: f.q, mode: "insensitive" } },
          { email: { contains: f.q, mode: "insensitive" } },
        ],
      }
    : {};

  const [lista, porEstado, porRol, sectores] = await Promise.all([
    db.usuario.findMany({
      where: { AND: [filtroPestana[f.pestana], busqueda] },
      include: { sector: { select: { nombre: true } } },
      // Activos primero, luego por jerarquía del rol y nombre.
      orderBy: [{ activo: "desc" }, { createdAt: "asc" }],
    }),
    db.usuario.groupBy({ by: ["activo"], where: busqueda, _count: { _all: true } }),
    db.usuario.groupBy({ by: ["rol"], _count: { _all: true } }),
    db.sector.findMany({ select: { id: true, nombre: true }, orderBy: { nombre: "asc" } }),
  ]);

  const orden = (r: Rol) => ROLES.indexOf(r);
  const filas: FilaUsuario[] = lista
    .sort((a, b) => Number(b.activo) - Number(a.activo) || orden(a.rol) - orden(b.rol))
    .map((u) => ({
      id: u.id,
      nombre: `${u.nombres} ${u.apellidos}`,
      foto: urlFotoPerfil(u),
      nombres: u.nombres,
      apellidos: u.apellidos,
      usuario: u.usuario,
      email: u.email,
      rol: u.rol,
      sectorId: u.sectorId,
      sector: u.sector?.nombre ?? null,
      activo: u.activo,
      acceso: u.ultimoAcceso ? fechaRelativa(u.ultimoAcceso) : "Sin acceso",
      esActual: u.id === actualId,
    }));

  const activos = porEstado.find((g) => g.activo)?._count._all ?? 0;
  const inactivos = porEstado.find((g) => !g.activo)?._count._all ?? 0;
  const contadores: Record<PestanaUsuarios, number> = { todos: activos + inactivos, activos, inactivos };
  const usuariosPorRol = Object.fromEntries(
    ROLES.map((r) => [r, porRol.find((g) => g.rol === r)?._count._all ?? 0]),
  ) as Record<Rol, number>;

  return { filas, contadores, usuariosPorRol, sectores };
}

/** Últimos inicios y cierres de sesión (incluye intentos fallidos). */
export async function registroDeAccesos(limite = 40): Promise<EventoAcceso[]> {
  const eventos = await db.auditoria.findMany({
    where: { accion: { in: ["LOGIN", "LOGIN_FALLIDO", "LOGOUT"] } },
    include: { usuario: { select: { nombres: true, apellidos: true } } },
    orderBy: { createdAt: "desc" },
    take: limite,
  });
  return eventos.map((e) => {
    const detalle = (e.detalle ?? {}) as { usuario?: string; ip?: string };
    const { fecha, hora } = partesLocales(e.createdAt);
    return {
      id: e.id,
      usuario: e.usuario ? `${e.usuario.nombres} ${e.usuario.apellidos}` : (detalle.usuario ?? "Usuario desconocido"),
      accion: e.accion as EventoAcceso["accion"],
      fecha,
      hora,
      ip: detalle.ip ?? null,
    };
  });
}
