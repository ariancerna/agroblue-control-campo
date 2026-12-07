import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { EstadoTicket, Prioridad, TipoComentario } from "@/generated/prisma/enums";
import type { UsuarioSesion } from "@/lib/auth";
import { db } from "@/lib/db";
import { filtroTicketsVisibles } from "@/lib/data/navegacion";
import { fechaCorta, hoyIso, partesLocales, sumarDias } from "@/lib/fechas";
import { urlFotoPerfil } from "@/lib/perfil";
import { ROL_INFO } from "@/lib/roles";
import { BUCKET_EVIDENCIAS, createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  CATEGORIA_TICKET,
  PESTANAS_TICKETS,
  ROLES_AGENTE,
  TIPO_TICKET,
  duracionCorta,
  duracionLarga,
  type PestanaTickets,
} from "@/lib/tickets";

const HORA_MS = 3_600_000;

export const esAgente = (u: Pick<UsuarioSesion, "rol">) => (ROLES_AGENTE as readonly string[]).includes(u.rol);

const nombreCorto = (u: { nombres: string; apellidos: string }) => `${u.nombres.split(" ")[0]} ${u.apellidos.charAt(0)}.`;
const nombreCompleto = (u: { nombres: string; apellidos: string }) => `${u.nombres} ${u.apellidos}`;

export type TonoSla = "danger" | "warning" | "normal" | "success";
export type SlaFila = { texto: string; tono: TonoSla; resuelto: boolean };

/** Texto de SLA para la lista: "Vence en 1h 20m", "Vence mañana", "Resuelto en 3 h". */
export function slaDeFila(t: { estado: EstadoTicket; createdAt: Date; slaVenceAt: Date; resueltoAt: Date | null }, ahora: Date): SlaFila {
  if (t.resueltoAt && (t.estado === "RESUELTO" || t.estado === "CERRADO")) {
    const ms = t.resueltoAt.getTime() - t.createdAt.getTime();
    const horas = Math.round(ms / HORA_MS);
    return { texto: `Resuelto en ${horas >= 1 ? `${horas} h` : duracionLarga(ms)}`, tono: "success", resuelto: true };
  }
  const restante = t.slaVenceAt.getTime() - ahora.getTime();
  if (restante < 0) return { texto: `Vencido hace ${duracionCorta(-restante)}`, tono: "danger", resuelto: false };
  const hoy = hoyIso(ahora);
  const diaVence = partesLocales(t.slaVenceAt).fecha;
  const tono: TonoSla = restante < 2 * HORA_MS ? "danger" : restante < 4 * HORA_MS ? "warning" : "normal";
  if (diaVence === sumarDias(hoy, 1) && restante >= 12 * HORA_MS) return { texto: "Vence mañana", tono, resuelto: false };
  if (diaVence > sumarDias(hoy, 1)) return { texto: `Vence el ${fechaCorta(diaVence).slice(0, 5)}`, tono, resuelto: false };
  return { texto: `Vence en ${duracionCorta(restante)}`, tono, resuelto: false };
}

export type FilaTicket = {
  codigo: string;
  asunto: string;
  meta: string;
  prioridad: Prioridad;
  solicitante: string;
  solicitanteCompleto: string;
  solicitanteFoto: string | null;
  sla: SlaFila;
  estado: EstadoTicket;
};

export type FiltrosTickets = { pestana: PestanaTickets; q: string };

export function leerFiltrosTickets(params: Record<string, string | string[] | undefined>): FiltrosTickets {
  const v = (x: string | string[] | undefined) => (Array.isArray(x) ? x[0] : x)?.trim() ?? "";
  const p = v(params.estado) as PestanaTickets;
  return { pestana: PESTANAS_TICKETS.some((t) => t.value === p) ? p : "todos", q: v(params.q).slice(0, 60) };
}

/** Lista, contadores por pestaña y KPIs de la mesa de ayuda. */
export async function obtenerMesaDeAyuda(usuario: UsuarioSesion, f: FiltrosTickets) {
  const ahora = new Date();
  const visibles = filtroTicketsVisibles(usuario);
  const busqueda: Prisma.TicketWhereInput = f.q
    ? {
        OR: [
          { asunto: { contains: f.q, mode: "insensitive" } },
          { codigo: { contains: f.q.replace(/^#?/, ""), mode: "insensitive" } },
          { solicitante: { OR: [{ nombres: { contains: f.q, mode: "insensitive" } }, { apellidos: { contains: f.q, mode: "insensitive" } }] } },
        ],
      }
    : {};
  const estados = PESTANAS_TICKETS.find((t) => t.value === f.pestana)?.estados;

  const hoy = hoyIso(ahora);
  const inicioMes = new Date(`${hoy.slice(0, 8)}01T00:00:00-05:00`);
  const inicioMesAnterior = new Date(`${sumarDias(`${hoy.slice(0, 8)}01`, -1).slice(0, 8)}01T00:00:00-05:00`);
  const haceSemana = new Date(ahora.getTime() - 7 * 24 * HORA_MS);

  const [filas, porEstado, resueltosMes, resueltosMesAnterior, sinResolverAntes, politicas] = await Promise.all([
    db.ticket.findMany({
      where: { ...visibles, ...busqueda, ...(estados ? { estado: { in: estados } } : {}) },
      orderBy: [{ codigo: "desc" }],
      take: 50,
      include: { solicitante: { select: { id: true, nombres: true, apellidos: true, fotoPath: true } } },
    }),
    db.ticket.groupBy({ by: ["estado"], where: { ...visibles, ...busqueda }, _count: { _all: true } }),
    db.ticket.findMany({
      where: { ...visibles, resueltoAt: { gte: inicioMes } },
      select: { createdAt: true, resueltoAt: true, slaVenceAt: true },
    }),
    db.ticket.findMany({
      where: { ...visibles, resueltoAt: { gte: inicioMesAnterior, lt: inicioMes } },
      select: { createdAt: true, resueltoAt: true, slaVenceAt: true },
    }),
    db.ticket.count({
      where: { ...visibles, createdAt: { lte: haceSemana }, OR: [{ resueltoAt: null }, { resueltoAt: { gt: haceSemana } }] },
    }),
    db.politicaSla.findMany(),
  ]);

  const conteo = (lista: EstadoTicket[] | null) =>
    porEstado.filter((e) => !lista || lista.includes(e.estado)).reduce((s, e) => s + e._count._all, 0);
  const contadores = Object.fromEntries(PESTANAS_TICKETS.map((t) => [t.value, conteo(t.estados)])) as Record<PestanaTickets, number>;

  // KPIs (sin la búsqueda: describen toda la mesa de ayuda visible).
  const [abiertos, enAtencion, sinResolver] = await Promise.all([
    db.ticket.count({ where: { ...visibles, estado: { in: ["REGISTRADO", "CLASIFICADO"] } } }),
    db.ticket.count({ where: { ...visibles, estado: "EN_DIAGNOSTICO" } }),
    db.ticket.count({ where: { ...visibles, estado: { notIn: ["RESUELTO", "CERRADO"] } } }),
  ]);
  const cumplimiento = (lista: typeof resueltosMes) =>
    lista.length ? Math.round((lista.filter((t) => t.resueltoAt! <= t.slaVenceAt).length / lista.length) * 100) : null;
  const promedio = (lista: typeof resueltosMes) =>
    lista.length ? lista.reduce((s, t) => s + (t.resueltoAt!.getTime() - t.createdAt.getTime()), 0) / lista.length / HORA_MS : null;
  const cMes = cumplimiento(resueltosMes);
  const cAnt = cumplimiento(resueltosMesAnterior);
  const pMes = promedio(resueltosMes);
  const pAnt = promedio(resueltosMesAnterior);
  const difAbiertos = sinResolver - sinResolverAntes;
  const mesAnterior = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "America/Lima" }).format(inicioMesAnterior).toLowerCase();
  const signo = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "");
  const difHoras = pMes !== null && pAnt !== null ? Math.round((pMes - pAnt) * 10) / 10 : null;

  const kpis = {
    abiertos: {
      value: abiertos,
      delta: `${signo(difAbiertos)}${Math.abs(difAbiertos)}`,
      trend: difAbiertos > 0 ? ("down" as const) : ("up" as const),
      caption: "vs. semana anterior",
    },
    enAtencion: { value: enAtencion, caption: "asignados a Soporte TI" },
    cumplimiento: {
      value: cMes === null ? "—" : `${cMes}%`,
      delta: cMes !== null && cAnt !== null ? `${signo(cMes - cAnt) || "+"}${Math.abs(cMes - cAnt)} pts` : undefined,
      trend: cMes !== null && cAnt !== null && cMes < cAnt ? ("down" as const) : ("up" as const),
      caption: "este mes",
    },
    tiempo: {
      value: pMes === null ? "—" : `${pMes.toLocaleString("en-US", { maximumFractionDigits: 1 })} h`,
      delta: difHoras === null ? undefined : `${signo(difHoras)}${Math.abs(difHoras).toLocaleString("en-US", { maximumFractionDigits: 1 })} h`,
      trend: (difHoras ?? 0) > 0 ? ("down" as const) : ("up" as const),
      caption: `vs. ${mesAnterior}`,
    },
  };

  const orden: Prioridad[] = ["ALTA", "MEDIA", "BAJA"];
  return {
    filas: filas.map(
      (t): FilaTicket => ({
        codigo: t.codigo,
        asunto: t.asunto,
        meta: `${t.codigo} · ${TIPO_TICKET[t.tipo]} · ${CATEGORIA_TICKET[t.categoria].corto}`,
        prioridad: t.prioridad,
        solicitante: nombreCorto(t.solicitante),
        solicitanteCompleto: nombreCompleto(t.solicitante),
        solicitanteFoto: urlFotoPerfil(t.solicitante),
        sla: slaDeFila(t, ahora),
        estado: t.estado,
      }),
    ),
    contadores,
    kpis,
    politicas: orden
      .map((p) => politicas.find((x) => x.prioridad === p))
      .filter((p) => p !== undefined)
      .map((p) => ({ prioridad: p.prioridad, horas: p.horasResolucion, descripcion: p.descripcion })),
  };
}

// ---------------------------------------------------------------------
//  Detalle
// ---------------------------------------------------------------------

export type ComentarioTicket = {
  id: string;
  tipo: TipoComentario;
  autor: string;
  autorFoto: string | null;
  cargo: string;
  esSolicitante: boolean;
  hora: string;
  contenido: string;
  adjunto: { nombre: string; url: string } | null;
};

export type PasoTicket = { estado: EstadoTicket; nombre: string; hora: string; estadoPaso: "hecho" | "actual" | "pendiente" };

const horaOFecha = (instante: Date, ahora: Date) => {
  const { fecha, hora } = partesLocales(instante);
  return fecha === hoyIso(ahora) ? hora : fechaCorta(fecha).slice(0, 5);
};

/** "hoy, 08:12 a. m." · "ayer, 06:30 p. m." · "12/05/2026, 09:00 a. m." */
function cuandoLargo(instante: Date, ahora: Date): string {
  const { fecha, hora } = partesLocales(instante);
  const [h, m] = hora.split(":").map(Number);
  const hora12 = `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
  const hoy = hoyIso(ahora);
  const dia = fecha === hoy ? "hoy" : fecha === sumarDias(hoy, -1) ? "ayer" : fechaCorta(fecha);
  return `${dia}, ${hora12}`;
}

export async function detalleTicket(codigoRuta: string, usuario: UsuarioSesion) {
  const codigo = `#${codigoRuta.replace(/^#/, "")}`;
  const agente = esAgente(usuario);
  const t = await db.ticket.findFirst({
    where: { codigo, ...filtroTicketsVisibles(usuario) },
    include: {
      solicitante: { select: { id: true, nombres: true, apellidos: true, rol: true, sector: { select: { nombre: true, fundo: { select: { nombre: true } } } } } },
      asignado: { select: { id: true, nombres: true, apellidos: true, fotoPath: true } },
      comentarios: {
        where: agente ? {} : { tipo: { not: "INTERNO" } },
        orderBy: { createdAt: "asc" },
        include: { autor: { select: { id: true, nombres: true, apellidos: true, rol: true, fotoPath: true } } },
      },
    },
  });
  if (!t) return null;

  const ahora = new Date();
  const politica = await db.politicaSla.findUnique({ where: { prioridad: t.prioridad } });
  const metaHoras = politica?.horasResolucion ?? Math.round((t.slaVenceAt.getTime() - t.createdAt.getTime()) / HORA_MS);

  // Adjuntos: enlaces firmados de corta duración.
  const rutas = t.comentarios.map((c) => c.adjuntoUrl).filter((r): r is string => Boolean(r));
  const firmadas = new Map<string, string>();
  if (rutas.length) {
    const { data } = await createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS).createSignedUrls(rutas, 1800);
    for (const d of data ?? []) if (d.path && d.signedUrl) firmadas.set(d.path, d.signedUrl);
  }

  const comentarios: ComentarioTicket[] = t.comentarios.map((c) => ({
    id: c.id,
    tipo: c.tipo,
    autor: c.tipo === "SISTEMA" || !c.autor ? "Sistema" : nombreCompleto(c.autor),
    autorFoto: c.tipo === "SISTEMA" || !c.autor ? null : urlFotoPerfil(c.autor),
    cargo: c.tipo === "SISTEMA" || !c.autor ? "Automático" : ROL_INFO[c.autor.rol].nombre,
    esSolicitante: c.autor?.id === t.solicitante.id,
    hora: horaOFecha(c.createdAt, ahora),
    contenido: c.contenido,
    adjunto:
      c.adjuntoUrl && firmadas.has(c.adjuntoUrl)
        ? { nombre: c.adjuntoUrl.split("/").pop()!.replace(/^\d+_/, ""), url: firmadas.get(c.adjuntoUrl)! }
        : null,
  }));

  // Ciclo de vida ITIL.
  const diagnostico = t.comentarios.find((c) => c.tipo === "SISTEMA" && c.contenido.startsWith("Diagnóstico iniciado"));
  const momentos: Record<EstadoTicket, Date | null> = {
    REGISTRADO: t.createdAt,
    CLASIFICADO: t.clasificadoAt,
    EN_DIAGNOSTICO: diagnostico?.createdAt ?? null,
    RESUELTO: t.resueltoAt,
    CERRADO: t.cerradoAt,
  };
  const orden: EstadoTicket[] = ["REGISTRADO", "CLASIFICADO", "EN_DIAGNOSTICO", "RESUELTO", "CERRADO"];
  const actual = orden.indexOf(t.estado);
  const nombres: Record<EstadoTicket, string> = {
    REGISTRADO: "Registrado",
    CLASIFICADO: "Clasificado",
    EN_DIAGNOSTICO: "Diagnóstico",
    RESUELTO: "Resuelto",
    CERRADO: "Cerrado",
  };
  const pasos: PasoTicket[] = orden.map((estado, i) => {
    // El último paso (Cerrado) ya alcanzado se muestra como hecho.
    const estadoPaso = i < actual || (i === actual && estado === "CERRADO") ? "hecho" : i === actual ? "actual" : "pendiente";
    const m = momentos[estado];
    return {
      estado,
      nombre: nombres[estado],
      estadoPaso,
      hora: estadoPaso === "pendiente" ? "—" : estadoPaso === "actual" && estado !== "REGISTRADO" && estado !== "RESUELTO" ? "En curso" : m ? horaOFecha(m, ahora) : "—",
    };
  });

  // SLA.
  const resuelto = Boolean(t.resueltoAt) && (t.estado === "RESUELTO" || t.estado === "CERRADO");
  const metaMs = metaHoras * HORA_MS;
  const transcurrido = (resuelto ? t.resueltoAt!.getTime() : ahora.getTime()) - t.createdAt.getTime();
  const restante = t.slaVenceAt.getTime() - ahora.getTime();
  let sla: { etiqueta: string; valor: string; tono: TonoSla; progreso: number; izquierda: string; meta: string };
  if (resuelto) {
    const dentro = t.resueltoAt! <= t.slaVenceAt;
    sla = {
      etiqueta: "Tiempo de resolución",
      valor: duracionLarga(transcurrido),
      tono: dentro ? "success" : "danger",
      progreso: 1,
      izquierda: dentro ? "Dentro del SLA" : "Fuera del SLA",
      meta: `Meta: ${metaHoras} h`,
    };
  } else {
    const fraccion = restante / metaMs;
    sla = {
      etiqueta: restante < 0 ? "SLA vencido" : "Tiempo restante (SLA)",
      valor: restante < 0 ? `hace ${duracionLarga(-restante)}` : duracionLarga(restante),
      tono: restante < 0 || fraccion < 0.25 ? "danger" : fraccion < 0.5 ? "warning" : "success",
      progreso: Math.min(1, Math.max(0, transcurrido / metaMs)),
      izquierda: `${duracionLarga(transcurrido)} transcurridas`,
      meta: `Meta: ${metaHoras} h`,
    };
  }

  // Registros del solicitante guardados en el dispositivo y aún sin sincronizar.
  const pendientes =
    t.categoria === "SINCRONIZACION"
      ? await Promise.all([
          db.atencion.findMany({
            where: { registradoPorId: t.solicitante.id, creadoOffline: true, sincronizadoAt: null },
            orderBy: { createdAt: "asc" },
            take: 10,
            select: { codigo: true, horaInicio: true, tipo: { select: { nombre: true } } },
          }),
          db.consumo.findMany({
            where: { registradoPorId: t.solicitante.id, origen: "MOVIL", sincronizadoAt: null },
            orderBy: { createdAt: "asc" },
            take: 10,
            select: { codigo: true, createdAt: true },
          }),
        ])
      : [[], []];
  const afectados = [
    ...pendientes[0].map((a) => ({ codigo: a.codigo, detalle: `${a.tipo.nombre} · ${a.horaInicio.toISOString().slice(11, 16)}` })),
    ...pendientes[1].map((c) => ({ codigo: c.codigo, detalle: `Consumo de insumos · ${partesLocales(c.createdAt).hora}` })),
  ];

  const esSolicitante = t.solicitante.id === usuario.id;
  return {
    id: t.id,
    codigo: t.codigo,
    asunto: t.asunto,
    tipo: t.tipo,
    prioridad: t.prioridad,
    estado: t.estado,
    nivel: t.nivelSoporte,
    reportado: `Reportado por ${nombreCompleto(t.solicitante)} · ${ROL_INFO[t.solicitante.rol].nombre} · ${cuandoLargo(t.createdAt, ahora)}`,
    solicitanteNombre: t.solicitante.nombres.split(" ")[0],
    pasos,
    comentarios,
    sla,
    detalles: {
      asignado: t.asignado ? nombreCompleto(t.asignado) : null,
      asignadoFoto: t.asignado ? urlFotoPerfil(t.asignado) : null,
      grupo: `Soporte TI · Nivel ${t.nivelSoporte}`,
      categoria: CATEGORIA_TICKET[t.categoria].nombre,
      impacto: `${t.impacto ? { ALTA: "Alto", MEDIA: "Medio", BAJA: "Bajo" }[t.impacto] : "—"} / ${{ ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" }[t.prioridad]}`,
      equipo: t.equipoAfectado ?? "—",
      ubicacion: t.ubicacion ?? (t.solicitante.sector ? `${t.solicitante.sector.nombre} · ${t.solicitante.sector.fundo.nombre}` : "—"),
      canal: t.canal,
    },
    afectados,
    permisos: {
      agente,
      esSolicitante,
      comentar: t.estado !== "CERRADO" && (agente || esSolicitante),
      escalar: agente && t.nivelSoporte < 2 && (t.estado === "REGISTRADO" || t.estado === "CLASIFICADO" || t.estado === "EN_DIAGNOSTICO"),
      avanzar: agente && (t.estado === "REGISTRADO" || t.estado === "CLASIFICADO" || t.estado === "EN_DIAGNOSTICO"),
      cerrar: t.estado === "RESUELTO" && (agente || esSolicitante),
    },
  };
}

export type DetalleTicket = NonNullable<Awaited<ReturnType<typeof detalleTicket>>>;
