"use server";

import { revalidatePath } from "next/cache";
import type { CategoriaTicket, EstadoTicket, Prioridad, TipoTicket } from "@/generated/prisma/enums";
import { validarPermiso, type UsuarioSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { esAgente } from "@/lib/data/tickets";
import { MAX_BYTES, TIPOS_FOTO } from "@/lib/evidencias";
import { crearTicket } from "@/lib/servicios/tickets";
import { BUCKET_EVIDENCIAS, createSupabaseAdminClient } from "@/lib/supabase/admin";
import { CATEGORIA_TICKET, PRIORIDAD_INFO, TIPO_TICKET, codigoEnRuta, duracionLarga } from "@/lib/tickets";

export type Adjunto = { nombre: string; tipo: string; tamano: number };
export type Subida = { path: string; token: string };
export type ResultadoTicket = { ok: boolean; error?: string; codigo?: string; comentarioId?: string; subida?: Subida };

const TIPOS: TipoTicket[] = ["INCIDENCIA", "SOLICITUD"];
const PRIORIDADES: Prioridad[] = ["BAJA", "MEDIA", "ALTA"];
const nombreSeguro = (n: string) =>
  n.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-60) || "captura.png";
const nombre = (u: UsuarioSesion) => `${u.nombres} ${u.apellidos}`;

function validarAdjunto(a: Adjunto | undefined): string | null {
  if (!a) return null;
  if (!(TIPOS_FOTO as readonly string[]).includes(a.tipo)) return "La captura debe ser una imagen JPG o PNG.";
  if (a.tamano > MAX_BYTES) return "La captura supera el tamaño máximo permitido.";
  return null;
}

/** URL firmada para que el navegador suba la captura directo al almacenamiento. */
async function prepararSubida(codigo: string, a: Adjunto): Promise<Subida | null> {
  const path = `tickets/${codigoEnRuta(codigo)}/${Date.now()}_${nombreSeguro(a.nombre)}`;
  const { data, error } = await createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS).createSignedUploadUrl(path);
  return error || !data ? null : { path: data.path, token: data.token };
}

async function ticketPermitido(ticketId: string, usuario: UsuarioSesion) {
  const ticket = await db.ticket.findUnique({
    where: { id: ticketId },
    include: { solicitante: { select: { id: true, nombres: true } } },
  });
  if (!ticket) return null;
  if (!esAgente(usuario) && ticket.solicitanteId !== usuario.id) return null;
  return ticket;
}

function refrescar(codigo: string) {
  revalidatePath("/mesa-de-ayuda");
  revalidatePath(`/mesa-de-ayuda/${codigoEnRuta(codigo)}`);
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------
//  Nuevo ticket
// ---------------------------------------------------------------------

export async function nuevoTicket(datos: {
  tipo: string;
  categoria: string;
  prioridad: string;
  asunto: string;
  descripcion: string;
  adjunto?: Adjunto;
}): Promise<ResultadoTicket> {
  const permiso = await validarPermiso("mesaAyuda", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };

  const tipo = datos.tipo as TipoTicket;
  const categoria = datos.categoria as CategoriaTicket;
  const prioridad = datos.prioridad as Prioridad;
  const asunto = datos.asunto.trim().slice(0, 120);
  const descripcion = datos.descripcion.trim().slice(0, 2000);
  if (!TIPOS.includes(tipo)) return { ok: false, error: "Elige si es una incidencia o una solicitud." };
  if (!(categoria in CATEGORIA_TICKET)) return { ok: false, error: "Elige una categoría." };
  if (!PRIORIDADES.includes(prioridad)) return { ok: false, error: "Elige la prioridad." };
  if (asunto.length < 5) return { ok: false, error: "Escribe un asunto de al menos 5 caracteres." };
  const errorAdjunto = validarAdjunto(datos.adjunto);
  if (errorAdjunto) return { ok: false, error: errorAdjunto };

  const usuario = await db.usuario.findUnique({
    where: { id: permiso.usuario.id },
    select: { sector: { select: { nombre: true, fundo: { select: { nombre: true } } } } },
  });

  const ticket = await crearTicket({
    asunto,
    descripcion: descripcion || asunto,
    tipo,
    categoria,
    prioridad,
    ubicacion: usuario?.sector ? `${usuario.sector.nombre} · ${usuario.sector.fundo.nombre}` : undefined,
    solicitanteId: permiso.usuario.id,
  });

  const subida = datos.adjunto ? await prepararSubida(ticket.codigo, datos.adjunto) : null;
  refrescar(ticket.codigo);
  return { ok: true, codigo: ticket.codigo, comentarioId: ticket.comentarios[0]?.id, subida: subida ?? undefined };
}

/** Guarda la ruta de la captura una vez subida (verifica que el archivo exista). */
export async function confirmarAdjunto(comentarioId: string, path: string): Promise<{ ok: boolean }> {
  const permiso = await validarPermiso("mesaAyuda", "edita");
  if (!permiso.ok) return { ok: false };
  const comentario = await db.ticketComentario.findUnique({
    where: { id: comentarioId },
    select: { autorId: true, adjuntoUrl: true, ticket: { select: { codigo: true } } },
  });
  const carpeta = `tickets/${codigoEnRuta(comentario?.ticket.codigo ?? "")}`;
  if (!comentario || comentario.autorId !== permiso.usuario.id || comentario.adjuntoUrl || !path.startsWith(`${carpeta}/`)) {
    return { ok: false };
  }
  const { data } = await createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS).list(carpeta, { limit: 100 });
  if (!data?.some((o) => `${carpeta}/${o.name}` === path)) return { ok: false };
  await db.ticketComentario.update({ where: { id: comentarioId }, data: { adjuntoUrl: path } });
  refrescar(comentario.ticket.codigo);
  return { ok: true };
}

// ---------------------------------------------------------------------
//  Respuestas
// ---------------------------------------------------------------------

export async function responderTicket(
  ticketId: string,
  datos: { contenido: string; interno: boolean; adjunto?: Adjunto },
): Promise<ResultadoTicket> {
  const permiso = await validarPermiso("mesaAyuda", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  const ticket = await ticketPermitido(ticketId, permiso.usuario);
  if (!ticket) return { ok: false, error: "No tienes acceso a este ticket." };
  if (ticket.estado === "CERRADO") return { ok: false, error: "El ticket está cerrado." };

  const contenido = datos.contenido.trim().slice(0, 2000);
  if (!contenido && !datos.adjunto) return { ok: false, error: "Escribe una respuesta." };
  const errorAdjunto = validarAdjunto(datos.adjunto);
  if (errorAdjunto) return { ok: false, error: errorAdjunto };
  const agente = esAgente(permiso.usuario);
  const interno = agente && datos.interno;

  // Avisos: la respuesta de Soporte TI llega al solicitante; la del solicitante, al responsable.
  const destinatarios = interno
    ? []
    : ticket.solicitanteId === permiso.usuario.id
      ? ticket.asignadoId
        ? [ticket.asignadoId]
        : (await db.usuario.findMany({ where: { rol: "SOPORTE_TI", activo: true }, select: { id: true } })).map((u) => u.id)
      : [ticket.solicitanteId];

  const [comentario] = await db.$transaction([
    db.ticketComentario.create({
      data: { ticketId, autorId: permiso.usuario.id, tipo: interno ? "INTERNO" : "PUBLICO", contenido: contenido || "Captura adjunta." },
    }),
    db.notificacion.createMany({
      data: destinatarios
        .filter((id) => id !== permiso.usuario.id)
        .map((usuarioId) => ({
          usuarioId,
          tipo: "TICKET" as const,
          titulo: `Nueva respuesta en ${ticket.codigo}`,
          mensaje: `${nombre(permiso.usuario)}: ${contenido.slice(0, 80) || "captura adjunta"}`,
          enlace: `/mesa-de-ayuda/${codigoEnRuta(ticket.codigo)}`,
        })),
    }),
    db.auditoria.create({
      data: {
        usuarioId: permiso.usuario.id,
        accion: "CREAR",
        entidad: "ticket_comentario",
        entidadId: ticketId,
        detalle: { codigo: ticket.codigo, interno },
      },
    }),
  ]);

  const subida = datos.adjunto ? await prepararSubida(ticket.codigo, datos.adjunto) : null;
  refrescar(ticket.codigo);
  return { ok: true, comentarioId: comentario.id, subida: subida ?? undefined };
}

// ---------------------------------------------------------------------
//  Ciclo de vida ITIL
// ---------------------------------------------------------------------

async function cambiarEstado(
  ticket: { id: string; codigo: string; solicitanteId: string; estado: EstadoTicket },
  usuario: UsuarioSesion,
  estado: EstadoTicket,
  datos: Record<string, unknown>,
  mensaje: string,
) {
  // Solo cambia si nadie lo movió antes (evita dobles clics o dos agentes a la vez).
  const { count } = await db.ticket.updateMany({ where: { id: ticket.id, estado: ticket.estado }, data: { estado, ...datos } });
  if (count === 0) return false;
  await db.$transaction([
    db.ticketComentario.create({ data: { ticketId: ticket.id, tipo: "SISTEMA", contenido: mensaje } }),
    ...(ticket.solicitanteId !== usuario.id
      ? [
          db.notificacion.create({
            data: {
              usuarioId: ticket.solicitanteId,
              tipo: "TICKET",
              titulo: `${ticket.codigo}: ${estado === "RESUELTO" ? "resuelto" : estado === "CERRADO" ? "cerrado" : "en atención"}`,
              mensaje,
              enlace: `/mesa-de-ayuda/${codigoEnRuta(ticket.codigo)}`,
            },
          }),
        ]
      : []),
    db.auditoria.create({
      data: { usuarioId: usuario.id, accion: "EDITAR", entidad: "ticket", entidadId: ticket.id, detalle: { codigo: ticket.codigo, estado } },
    }),
  ]);
  return true;
}

/** Avanza al siguiente paso: Registrado → Clasificado → Diagnóstico → Resuelto (solo Soporte TI). */
export async function avanzarTicket(ticketId: string): Promise<ResultadoTicket> {
  const permiso = await validarPermiso("mesaAyuda", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  if (!esAgente(permiso.usuario)) return { ok: false, error: "Solo Soporte TI puede cambiar el estado del ticket." };
  const ticket = await ticketPermitido(ticketId, permiso.usuario);
  if (!ticket) return { ok: false, error: "Ticket no encontrado." };

  const yo = nombre(permiso.usuario);
  const ahora = new Date();
  let ok = false;
  if (ticket.estado === "REGISTRADO") {
    const politica = await db.politicaSla.findUnique({ where: { prioridad: ticket.prioridad } });
    ok = await cambiarEstado(
      ticket,
      permiso.usuario,
      "CLASIFICADO",
      { clasificadoAt: ahora, asignadoId: ticket.asignadoId ?? permiso.usuario.id, impacto: ticket.impacto ?? ticket.prioridad },
      `Ticket clasificado como ${TIPO_TICKET[ticket.tipo]} · ${CATEGORIA_TICKET[ticket.categoria].corto} con prioridad ${PRIORIDAD_INFO[ticket.prioridad].nombre}. ` +
        `Asignado a ${yo} (Soporte TI). SLA de resolución: ${politica?.horasResolucion ?? "—"} horas.`,
    );
  } else if (ticket.estado === "CLASIFICADO") {
    ok = await cambiarEstado(ticket, permiso.usuario, "EN_DIAGNOSTICO", { asignadoId: ticket.asignadoId ?? permiso.usuario.id }, `Diagnóstico iniciado por ${yo}.`);
  } else if (ticket.estado === "EN_DIAGNOSTICO") {
    const duracion = ahora.getTime() - ticket.createdAt.getTime();
    const dentro = ahora <= ticket.slaVenceAt;
    ok = await cambiarEstado(
      ticket,
      permiso.usuario,
      "RESUELTO",
      { resueltoAt: ahora },
      `Ticket marcado como resuelto por ${yo}. Tiempo de resolución: ${duracionLarga(duracion)} (${dentro ? "dentro" : "fuera"} del SLA).`,
    );
  } else {
    return { ok: false, error: "El ticket ya está resuelto." };
  }
  if (!ok) return { ok: false, error: "El ticket cambió mientras lo veías. Actualiza la página." };
  refrescar(ticket.codigo);
  return { ok: true };
}

/** Escala el ticket al nivel 2 de soporte. */
export async function escalarTicket(ticketId: string): Promise<ResultadoTicket> {
  const permiso = await validarPermiso("mesaAyuda", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  if (!esAgente(permiso.usuario)) return { ok: false, error: "Solo Soporte TI puede escalar tickets." };
  const ticket = await ticketPermitido(ticketId, permiso.usuario);
  if (!ticket || ticket.estado === "RESUELTO" || ticket.estado === "CERRADO") return { ok: false, error: "Este ticket no se puede escalar." };
  const { count } = await db.ticket.updateMany({ where: { id: ticketId, nivelSoporte: 1 }, data: { nivelSoporte: 2 } });
  if (count === 0) return { ok: false, error: "El ticket ya está en nivel 2." };
  await db.$transaction([
    db.ticketComentario.create({
      data: { ticketId, tipo: "SISTEMA", contenido: `Ticket escalado a Soporte TI · Nivel 2 por ${nombre(permiso.usuario)}.` },
    }),
    db.auditoria.create({
      data: { usuarioId: permiso.usuario.id, accion: "EDITAR", entidad: "ticket", entidadId: ticketId, detalle: { codigo: ticket.codigo, nivel: 2 } },
    }),
  ]);
  refrescar(ticket.codigo);
  return { ok: true };
}

/** Cierra un ticket resuelto: lo confirma el solicitante o Soporte TI. */
export async function cerrarTicket(ticketId: string): Promise<ResultadoTicket> {
  const permiso = await validarPermiso("mesaAyuda", "edita");
  if (!permiso.ok) return { ok: false, error: permiso.error };
  const ticket = await ticketPermitido(ticketId, permiso.usuario);
  if (!ticket || ticket.estado !== "RESUELTO") return { ok: false, error: "Solo se cierran tickets resueltos." };
  const ok = await cambiarEstado(ticket, permiso.usuario, "CERRADO", { cerradoAt: new Date() }, `Ticket cerrado por ${nombre(permiso.usuario)}.`);
  if (!ok) return { ok: false, error: "El ticket cambió mientras lo veías. Actualiza la página." };
  refrescar(ticket.codigo);
  return { ok: true };
}
