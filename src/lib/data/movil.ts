import "server-only";
import type { Prioridad } from "@/generated/prisma/enums";
import type { UsuarioSesion } from "@/lib/auth";
import { datosDeNavegacion, filtroTicketsVisibles } from "@/lib/data/navegacion";
import { nivelDeStock, type NivelStock } from "@/lib/data/stock";
import { slaDeFila, type SlaFila } from "@/lib/data/tickets";
import { db } from "@/lib/db";
import { aFechaDb, desdeHoraDb, hoyIso } from "@/lib/fechas";
import { formatQuantity } from "@/lib/format";
import { estadoAtencion } from "@/lib/status";
import { codigoEnRuta } from "@/lib/tickets";
import { UNIDAD_CORTA } from "@/lib/unidades";

export type AtencionMovil = {
  codigo: string;
  tipo: string;
  meta: string;
  porSincronizar: boolean;
  estado: { label: string; tone: (typeof estadoAtencion)[keyof typeof estadoAtencion]["tone"] };
};

export type InsumoMovil = { codigo: string; nombre: string; meta: string; nivel: NivelStock };

export type TicketMovil = { codigo: string; href: string; asunto: string; meta: string; prioridad: Prioridad; sla: SlaFila };

/** Una cifra del resumen; con enlace, lleva al módulo donde se ve el detalle. */
export type DatoResumen = { valor: number; texto: string; href: string | null; tono?: "warning" | "danger" };

export type ListaInicio =
  | { tipo: "atenciones"; titulo: string; vacio: string; href: string; items: AtencionMovil[] }
  | { tipo: "stock"; titulo: string; vacio: string; href: string; items: InsumoMovil[] }
  | { tipo: "tickets"; titulo: string; vacio: string; href: string; items: TicketMovil[] };

export type InicioMovil = {
  sector: string | null;
  resumen: { titulo: string; datos: DatoResumen[] };
  lista: ListaInicio;
  /** Atenciones del usuario guardadas sin conexión que aún no se sincronizan. */
  porSincronizar: number;
};

const ITEMS = 4;
const plural = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);
const nombreCorto = (u: { nombres: string; apellidos: string }) => `${u.nombres.split(" ")[0]} ${u.apellidos.charAt(0)}.`;

const incluirAtencion = {
  tipo: { select: { nombre: true } },
  lote: { select: { codigo: true, sector: { select: { nombre: true } } } },
  responsable: { select: { nombres: true, apellidos: true } },
} as const;

type FilaAtencion = Awaited<ReturnType<typeof db.atencion.findMany<{ include: typeof incluirAtencion }>>>[number];

function aAtencionMovil(a: FilaAtencion, conResponsable: boolean): AtencionMovil {
  const lugar = `${a.lote.sector.nombre} · ${a.lote.codigo} · ${desdeHoraDb(a.horaInicio)}`;
  return {
    codigo: a.codigo,
    tipo: a.tipo.nombre,
    meta: conResponsable ? `${nombreCorto(a.responsable)} · ${lugar}` : lugar,
    porSincronizar: a.creadoOffline && !a.sincronizadoAt,
    estado: estadoAtencion[a.estado],
  };
}

/**
 * Inicio de la app móvil según el rol:
 * - Supervisor: su jornada (lo que registró o tiene a cargo hoy).
 * - Administración y Jefe de campo: el día en todo el fundo.
 * - Almacén: insumos por reponer y solicitudes.
 * - Soporte TI: tickets abiertos y su SLA.
 */
export async function inicioMovil(usuario: UsuarioSesion): Promise<InicioMovil> {
  const hoyTexto = hoyIso();
  const hoy = aFechaDb(hoyTexto);
  const historialDeHoy = `/historial?desde=${hoyTexto}&hasta=${hoyTexto}`;
  const delDia = { fecha: hoy, estado: { not: "BORRADOR" as const } };

  const [sector, porSincronizar, datos] = await Promise.all([
    usuario.sectorId ? db.sector.findUnique({ where: { id: usuario.sectorId }, select: { nombre: true } }) : null,
    db.atencion.count({ where: { registradoPorId: usuario.id, creadoOffline: true, sincronizadoAt: null } }),
    (async (): Promise<Pick<InicioMovil, "resumen" | "lista">> => {
      switch (usuario.rol) {
        case "ADMINISTRADOR":
        case "JEFE_CAMPO": {
          const [atenciones, total, insumos, { counts }] = await Promise.all([
            db.atencion.findMany({
              where: delDia,
              include: incluirAtencion,
              orderBy: [{ horaInicio: "desc" }, { codigo: "desc" }],
              take: ITEMS,
            }),
            db.atencion.count({ where: delDia }),
            db.consumoDetalle.findMany({ where: { consumo: { fecha: hoy } }, distinct: ["insumoId"], select: { insumoId: true } }),
            datosDeNavegacion(usuario),
          ]);
          const stockBajo = counts["/stock"];
          return {
            resumen: {
              titulo: "Hoy en el fundo",
              datos: [
                { valor: total, texto: plural(total, "Atención", "Atenciones"), href: historialDeHoy },
                { valor: insumos.length, texto: plural(insumos.length, "Insumo usado", "Insumos usados"), href: "/stock" },
                { valor: stockBajo, texto: "Stock bajo", href: "/stock", tono: stockBajo > 0 ? "warning" : undefined },
              ],
            },
            lista: {
              tipo: "atenciones",
              titulo: "Últimas atenciones",
              vacio: "Aún no se registran atenciones hoy.",
              href: historialDeHoy,
              items: atenciones.map((a) => aAtencionMovil(a, true)),
            },
          };
        }

        case "ALMACEN": {
          const [insumos, solicitudes, consumos] = await Promise.all([
            db.insumo.findMany({
              where: { activo: true, stockActual: { lt: db.insumo.fields.stockMinimo } },
              select: { codigo: true, nombre: true, unidad: true, stockActual: true, stockMinimo: true },
            }),
            db.solicitudReposicion.count({ where: { estado: { in: ["PENDIENTE", "APROBADA"] } } }),
            db.consumo.count({ where: { fecha: hoy } }),
          ]);
          const porReponer = insumos
            .map((i) => ({ ...i, stock: Number(i.stockActual), minimo: Number(i.stockMinimo) }))
            .sort((a, b) => a.stock / a.minimo - b.stock / b.minimo);
          return {
            resumen: {
              titulo: "Almacén hoy",
              datos: [
                { valor: porReponer.length, texto: "Stock bajo", href: "/stock", tono: porReponer.length > 0 ? "warning" : undefined },
                { valor: solicitudes, texto: plural(solicitudes, "Solicitud", "Solicitudes"), href: "/stock?solicitudes=1" },
                { valor: consumos, texto: plural(consumos, "Consumo", "Consumos"), href: "/stock" },
              ],
            },
            lista: {
              tipo: "stock",
              titulo: "Insumos por reponer",
              vacio: "Todos los insumos están sobre su stock mínimo.",
              href: "/stock",
              items: porReponer.slice(0, ITEMS).map((i) => ({
                codigo: i.codigo,
                nombre: i.nombre,
                meta: `Quedan ${formatQuantity(i.stock, UNIDAD_CORTA[i.unidad])} · mínimo ${formatQuantity(i.minimo, UNIDAD_CORTA[i.unidad])}`,
                nivel: nivelDeStock(i.stock, i.minimo),
              })),
            },
          };
        }

        case "SOPORTE_TI": {
          const ahora = new Date();
          const abiertos = { ...filtroTicketsVisibles(usuario), estado: { notIn: ["RESUELTO" as const, "CERRADO" as const] } };
          const [tickets, total, vencidos, sinAsignar] = await Promise.all([
            db.ticket.findMany({
              where: abiertos,
              orderBy: { slaVenceAt: "asc" },
              take: ITEMS,
              select: {
                codigo: true,
                asunto: true,
                prioridad: true,
                estado: true,
                createdAt: true,
                slaVenceAt: true,
                resueltoAt: true,
                solicitante: { select: { nombres: true, apellidos: true } },
              },
            }),
            db.ticket.count({ where: abiertos }),
            db.ticket.count({ where: { ...abiertos, slaVenceAt: { lt: ahora } } }),
            db.ticket.count({ where: { ...abiertos, asignadoId: null } }),
          ]);
          return {
            resumen: {
              titulo: "Mesa de ayuda",
              datos: [
                { valor: total, texto: plural(total, "Abierto", "Abiertos"), href: "/mesa-de-ayuda" },
                { valor: sinAsignar, texto: "Sin asignar", href: "/mesa-de-ayuda?estado=abiertos" },
                { valor: vencidos, texto: "SLA vencido", href: "/mesa-de-ayuda", tono: vencidos > 0 ? "danger" : undefined },
              ],
            },
            lista: {
              tipo: "tickets",
              titulo: "Tickets por atender",
              vacio: "No hay tickets abiertos.",
              href: "/mesa-de-ayuda",
              items: tickets.map((t) => ({
                codigo: t.codigo,
                href: `/mesa-de-ayuda/${codigoEnRuta(t.codigo)}`,
                asunto: t.asunto,
                meta: `${t.codigo} · ${nombreCorto(t.solicitante)}`,
                prioridad: t.prioridad,
                sla: slaDeFila(t, ahora),
              })),
            },
          };
        }

        default: {
          // Supervisor: su jornada.
          const mias = { OR: [{ registradoPorId: usuario.id }, { responsableId: usuario.id }] };
          const [atenciones, lineasInsumos] = await Promise.all([
            db.atencion.findMany({ where: { ...delDia, ...mias }, include: incluirAtencion, orderBy: { horaInicio: "desc" } }),
            db.consumoDetalle.count({ where: { consumo: { fecha: hoy, registradoPorId: usuario.id } } }),
          ]);
          const pendientes = atenciones.filter((a) => a.estado === "PENDIENTE" || (a.creadoOffline && !a.sincronizadoAt)).length;
          return {
            resumen: {
              titulo: "Tu jornada de hoy",
              datos: [
                { valor: atenciones.length, texto: plural(atenciones.length, "Atención", "Atenciones"), href: historialDeHoy },
                { valor: lineasInsumos, texto: plural(lineasInsumos, "Insumo", "Insumos"), href: null },
                { valor: pendientes, texto: plural(pendientes, "Pendiente", "Pendientes"), href: `${historialDeHoy}&estado=PENDIENTE`, tono: pendientes > 0 ? "warning" : undefined },
              ],
            },
            lista: {
              tipo: "atenciones",
              titulo: "Mis atenciones de hoy",
              vacio: "Aún no registras atenciones hoy.",
              href: historialDeHoy,
              items: atenciones.map((a) => aAtencionMovil(a, false)),
            },
          };
        }
      }
    })(),
  ]);

  return { sector: sector?.nombre ?? null, porSincronizar, ...datos };
}
