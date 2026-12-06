// Carga inicial de datos del Fundo Villa Alegre.
// Ejecutar con: npx prisma db seed
//
// - Borra los datos de las tablas de la aplicación y los usuarios de Auth del dominio @agroblue.pe.
// - Crea los usuarios en Supabase Auth (contraseña en SEED_PASSWORD o la de ejemplo).
// - Crea el bucket privado "evidencias" y sube las fotos de ejemplo.
// - Traslada las fechas para que el día de referencia de los datos sea el día actual.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient } from "@supabase/supabase-js";
import { Prisma, PrismaClient, type Rol, type UnidadMedida } from "../src/generated/prisma/client";
import { atencionesSemilla, DIA_REFERENCIA, type TipoAtencionClave } from "./seed/historial";

const DOMINIO = "agroblue.pe";
const PASSWORD = process.env.SEED_PASSWORD ?? "AgroBlue2026!";
const BUCKET = "evidencias";
const ZONA = "America/Lima";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }) });
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------------------------------------------------------------------
//  Fechas: los datos se escribieron con el 16/05/2026 como "hoy".
// ---------------------------------------------------------------------

const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
const DIA_MS = 86_400_000;
const desplazamiento = Math.round((Date.parse(hoy) - Date.parse(DIA_REFERENCIA)) / DIA_MS);

/** "2026-05-16T09:40" (hora local del diseño) → misma hora, trasladada al calendario actual. */
function trasladar(isoLocal: string): string {
  const [dia, hora = "00:00"] = isoLocal.split("T");
  const nuevoDia = new Date(Date.parse(dia) + desplazamiento * DIA_MS).toISOString().slice(0, 10);
  return `${nuevoDia}T${hora}`;
}

/** Instante real a partir de una fecha y hora local de Lima (UTC−5, sin horario de verano). */
const instante = (isoLocal: string) => new Date(`${trasladar(isoLocal)}:00-05:00`);
const soloFecha = (isoLocal: string) => new Date(`${trasladar(isoLocal).slice(0, 10)}T00:00:00Z`);
const hora = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`);

function sumarMinutos(isoLocal: string, minutos: number): string {
  const fecha = new Date(`${isoLocal}:00Z`);
  return new Date(fecha.getTime() + minutos * 60_000).toISOString().slice(0, 16);
}

// ---------------------------------------------------------------------
//  Catálogos
// ---------------------------------------------------------------------

type UsuarioSemilla = {
  usuario: string;
  nombres: string;
  apellidos: string;
  rol: Rol;
  sector?: string;
  activo?: boolean;
  ultimoAcceso: string;
};

const usuarios: UsuarioSemilla[] = [
  { usuario: "mtorres", nombres: "María", apellidos: "Torres", rol: "ADMINISTRADOR", ultimoAcceso: "2026-05-16T10:42" },
  { usuario: "jramos", nombres: "Jorge", apellidos: "Ramos", rol: "JEFE_CAMPO", ultimoAcceso: "2026-05-16T07:15" },
  { usuario: "cmendoza", nombres: "Carlos", apellidos: "Mendoza", rol: "SUPERVISOR", sector: "Sector A", ultimoAcceso: "2026-05-16T09:40" },
  { usuario: "lrojas", nombres: "Lucía", apellidos: "Rojas", rol: "SUPERVISOR", sector: "Sector B", ultimoAcceso: "2026-05-16T08:55" },
  { usuario: "psalas", nombres: "Pedro", apellidos: "Salas", rol: "SUPERVISOR", sector: "Sector C", ultimoAcceso: "2026-05-16T08:20" },
  { usuario: "aquispe", nombres: "Ana", apellidos: "Quispe", rol: "ALMACEN", ultimoAcceso: "2026-05-16T09:52" },
  { usuario: "kquispe", nombres: "Kevin", apellidos: "Quispe", rol: "SOPORTE_TI", ultimoAcceso: "2026-05-15T18:30" },
  { usuario: "rvilchez", nombres: "Rosa", apellidos: "Vílchez", rol: "ALMACEN", activo: false, ultimoAcceso: "2026-04-12T17:05" },
];

const sectores = ["Sector A", "Sector B", "Sector C", "Sector D"];
const variedades = ["Ventura", "Emerald", "Biloxi"];

const trabajadores = [
  "Juan Pérez", "Rosa Mamani", "Luis Vega", "Kelly Soto", "Andrés Flores", "Miguel Huamán",
  "Carmen Díaz", "José Castillo", "Elena Ruiz", "Raúl Chávez", "Pilar Gómez", "Víctor León",
];

const tiposAtencion: { clave: TipoAtencionClave; nombre: string; icono: string }[] = [
  { clave: "fertilizacion", nombre: "Fertilización", icono: "leaf" },
  { clave: "riego", nombre: "Riego tecnificado", icono: "droplet" },
  { clave: "fitosanitario", nombre: "Control fitosanitario", icono: "shield" },
  { clave: "cosecha", nombre: "Cosecha", icono: "package" },
  { clave: "mantenimiento", nombre: "Mantenimiento", icono: "edit" },
  { clave: "otro", nombre: "Otro", icono: "more" },
];

type InsumoSemilla = {
  codigo: string;
  nombre: string;
  categoria: string;
  unidad: UnidadMedida;
  /** Stock al día de referencia (después de todos los movimientos). */
  stockFinal: number;
  stockMinimo: number;
  capacidad: number;
  ubicacion: string;
  ingreso: { fecha: string; cantidad: number; guia: string };
};

const insumos: InsumoSemilla[] = [
  { codigo: "INS-001", nombre: "Urea agrícola 46% N", categoria: "Fertilizante nitrogenado", unidad: "KG", stockFinal: 40, stockMinimo: 100, capacidad: 500, ubicacion: "Almacén central · E-02", ingreso: { fecha: "2026-05-02T08:00", cantidad: 500, guia: "GR-0074" } },
  { codigo: "INS-002", nombre: "Sulfato de potasio", categoria: "Fertilizante potásico", unidad: "KG", stockFinal: 320, stockMinimo: 120, capacidad: 600, ubicacion: "Almacén central · E-03", ingreso: { fecha: "2026-04-28T08:30", cantidad: 400, guia: "GR-0071" } },
  { codigo: "INS-003", nombre: "Ácido fosfórico 85%", categoria: "Acondicionador", unidad: "L", stockFinal: 58, stockMinimo: 20, capacidad: 100, ubicacion: "Almacén químicos · Q-01", ingreso: { fecha: "2026-04-25T09:00", cantidad: 80, guia: "GR-0069" } },
  { codigo: "INS-004", nombre: "Nitrato de calcio", categoria: "Fertilizante cálcico", unidad: "KG", stockFinal: 210, stockMinimo: 80, capacidad: 400, ubicacion: "Almacén central · E-04", ingreso: { fecha: "2026-04-30T08:15", cantidad: 300, guia: "GR-0072" } },
  { codigo: "INS-005", nombre: "Fungicida cúprico", categoria: "Fitosanitario", unidad: "L", stockFinal: 12, stockMinimo: 15, capacidad: 60, ubicacion: "Almacén químicos · Q-02", ingreso: { fecha: "2026-04-20T10:00", cantidad: 40, guia: "GR-0066" } },
  { codigo: "INS-006", nombre: "Guantes de nitrilo", categoria: "Equipo de protección", unidad: "PARES", stockFinal: 18, stockMinimo: 30, capacidad: 150, ubicacion: "Almacén central · E-07", ingreso: { fecha: "2026-04-15T11:00", cantidad: 100, guia: "GR-0063" } },
  { codigo: "INS-007", nombre: "Quelato de zinc", categoria: "Micronutriente", unidad: "L", stockFinal: 26, stockMinimo: 10, capacidad: 60, ubicacion: "Almacén químicos · Q-03", ingreso: { fecha: "2026-04-22T09:30", cantidad: 40, guia: "GR-0067" } },
  { codigo: "INS-008", nombre: "NPK 20-20-20", categoria: "Fertilizante compuesto", unidad: "KG", stockFinal: 180, stockMinimo: 100, capacidad: 600, ubicacion: "Almacén central · E-05", ingreso: { fecha: "2026-04-26T08:45", cantidad: 400, guia: "GR-0070" } },
];

const politicasSla = [
  { prioridad: "ALTA" as const, horasResolucion: 4, descripcion: "Impide registrar en campo" },
  { prioridad: "MEDIA" as const, horasResolucion: 8, descripcion: "Afecta parte de la operación" },
  { prioridad: "BAJA" as const, horasResolucion: 24, descripcion: "Consulta o mejora" },
];

const descripcionesAtencion: Record<string, string> = {
  "AT-1294":
    "Aplicación de fertilizante nitrogenado en el lote 03 según el programa nutricional de la campaña. Personal con equipo de protección completo. Área trabajada: 2.5 ha.",
};

const evidenciasAT1294 = [
  { archivo: "campo_lote03_0941.png", tomada: "2026-05-16T09:41" },
  { archivo: "campo_lote03_0943.png", tomada: "2026-05-16T09:43" },
  { archivo: "campo_lote03_1058.png", tomada: "2026-05-16T10:58" },
];

// ---------------------------------------------------------------------
//  Limpieza
// ---------------------------------------------------------------------

async function limpiar() {
  const tablas = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tablas.length) {
    await db.$executeRawUnsafe(
      `TRUNCATE TABLE ${tablas.map((t) => `"public"."${t.tablename}"`).join(", ")} CASCADE`,
    );
  }

  for (let pagina = 1; ; pagina++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page: pagina, perPage: 200 });
    if (error) throw error;
    const propios = data.users.filter((u) => u.email?.endsWith(`@${DOMINIO}`));
    for (const u of propios) {
      const { error: errorBorrado } = await supabase.auth.admin.deleteUser(u.id);
      if (errorBorrado) throw errorBorrado;
    }
    if (data.users.length < 200) break;
  }
}

async function prepararBucket() {
  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) throw error;
  if (!buckets.some((b) => b.id === BUCKET)) {
    const { error: errorCrear } = await supabase.storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: 5 * 1024 * 1024,
      allowedMimeTypes: ["image/jpeg", "image/png"],
    });
    if (errorCrear) throw errorCrear;
  }
}

// ---------------------------------------------------------------------
//  Mesa de ayuda y avisos (relativos a la hora de la carga, para que el SLA se vea vigente)
// ---------------------------------------------------------------------

type TicketSemilla = {
  numero: number;
  asunto: string;
  descripcion: string;
  tipo: "INCIDENCIA" | "SOLICITUD";
  categoria: "ACCESO" | "SINCRONIZACION" | "EQUIPO" | "REPORTES" | "USUARIOS" | "CATALOGO" | "RENDIMIENTO" | "OTRO";
  prioridad: "ALTA" | "MEDIA" | "BAJA";
  solicitante: string;
  estado: "REGISTRADO" | "CLASIFICADO" | "EN_DIAGNOSTICO" | "RESUELTO" | "CERRADO";
  /** Minutos desde el registro hasta la carga. */
  hace: number;
  /** Minutos desde el registro hasta la resolución. */
  resueltoEn?: number;
  equipo?: string;
};

const ticketsSemilla: TicketSemilla[] = [
  { numero: 131, asunto: "Error al exportar historial a Excel", descripcion: "Al exportar el historial del mes el archivo sale vacío.", tipo: "INCIDENCIA", categoria: "REPORTES", prioridad: "MEDIA", solicitante: "Carlos Mendoza", estado: "CERRADO", hace: 16 * 1440 + 300, resueltoEn: 300 },
  { numero: 132, asunto: "Restablecer contraseña", descripcion: "Olvidé mi contraseña y no puedo ingresar desde la tablet.", tipo: "SOLICITUD", categoria: "ACCESO", prioridad: "MEDIA", solicitante: "Pedro Salas", estado: "CERRADO", hace: 12 * 1440 + 200, resueltoEn: 60 },
  { numero: 133, asunto: "Tablet no carga el mapa de lotes", descripcion: "La tablet del Sector B se queda en blanco al abrir el mapa de lotes.", tipo: "INCIDENCIA", categoria: "EQUIPO", prioridad: "ALTA", solicitante: "Lucía Rojas", estado: "CERRADO", hace: 9 * 1440 + 400, resueltoEn: 210, equipo: "Tablet TAB-B01" },
  { numero: 134, asunto: "Agregar lote 06 al Sector D", descripcion: "Se habilitó un nuevo lote en el Sector D y no aparece al registrar atenciones.", tipo: "SOLICITUD", categoria: "CATALOGO", prioridad: "BAJA", solicitante: "Jorge Ramos", estado: "RESUELTO", hace: 4 * 1440 + 120, resueltoEn: 240 },
  { numero: 135, asunto: "Lentitud al cargar el historial", descripcion: "El historial demora más de un minuto en cargar cuando filtro por mes.", tipo: "INCIDENCIA", categoria: "RENDIMIENTO", prioridad: "MEDIA", solicitante: "Carlos Mendoza", estado: "RESUELTO", hace: 1440 + 240, resueltoEn: 180 },
  { numero: 136, asunto: "Permiso de stock para jefe de campo", descripcion: "Necesito poder registrar ingresos de almacén cuando Ana no está.", tipo: "SOLICITUD", categoria: "USUARIOS", prioridad: "BAJA", solicitante: "Jorge Ramos", estado: "REGISTRADO", hace: 300 },
  { numero: 137, asunto: "Agregar insumo nuevo al catálogo", descripcion: "Llegó bioestimulante a base de algas (presentación de 20 L) y no está en el catálogo.", tipo: "SOLICITUD", categoria: "CATALOGO", prioridad: "BAJA", solicitante: "Ana Quispe", estado: "REGISTRADO", hace: 120 },
  { numero: 138, asunto: "Notificaciones de stock duplicadas", descripcion: "Me llegan dos avisos iguales de stock bajo para el mismo insumo.", tipo: "INCIDENCIA", categoria: "OTRO", prioridad: "MEDIA", solicitante: "Ana Quispe", estado: "REGISTRADO", hace: 180 },
  { numero: 139, asunto: "Reporte mensual no descarga en PDF", descripcion: "Al presionar «Descargar PDF» en Reportes no pasa nada en mi computadora.", tipo: "INCIDENCIA", categoria: "REPORTES", prioridad: "MEDIA", solicitante: "María Torres", estado: "EN_DIAGNOSTICO", hace: 60 },
  { numero: 140, asunto: "Crear usuario para nuevo supervisor", descripcion: "Ingresa un nuevo supervisor para el Sector D el lunes. Necesita usuario con perfil de supervisor.", tipo: "SOLICITUD", categoria: "USUARIOS", prioridad: "MEDIA", solicitante: "Jorge Ramos", estado: "CLASIFICADO", hace: 120 },
  { numero: 141, asunto: "No puedo ingresar al sistema", descripcion: "Me aparece «usuario o contraseña incorrectos» aunque la escribo bien.", tipo: "INCIDENCIA", categoria: "ACCESO", prioridad: "ALTA", solicitante: "Pedro Salas", estado: "REGISTRADO", hace: 75 },
  { numero: 142, asunto: "Error al sincronizar tablet de campo", descripcion: "Desde las 8:00 a. m. los registros de atenciones quedan como “pendiente de sincronizar” en la tablet del Sector B. Ya reinicié la tablet y sigue igual.", tipo: "INCIDENCIA", categoria: "SINCRONIZACION", prioridad: "ALTA", solicitante: "Lucía Rojas", estado: "EN_DIAGNOSTICO", hace: 160, equipo: "Tablet TAB-B02" },
];

const TIPO_NOMBRE = { INCIDENCIA: "Incidencia", SOLICITUD: "Solicitud" };
const CATEGORIA_CORTA = { ACCESO: "Acceso", SINCRONIZACION: "Sincronización", EQUIPO: "Equipo", REPORTES: "Reportes", USUARIOS: "Usuarios", CATALOGO: "Catálogo", RENDIMIENTO: "Rendimiento", OTRO: "Otro" };
const PRIORIDAD_NOMBRE = { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" };
const ORDEN_ESTADOS = ["REGISTRADO", "CLASIFICADO", "EN_DIAGNOSTICO", "RESUELTO", "CERRADO"];

function duracion(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
}

async function sembrarMesaDeAyuda(idUsuario: (nombre: string) => string, haceMin: (minutos: number) => Date) {
  const soporte = idUsuario("Kevin Quispe");
  const horas = Object.fromEntries(politicasSla.map((p) => [p.prioridad, p.horasResolucion]));

  for (const t of ticketsSemilla) {
    const codigo = `#T-${String(t.numero).padStart(4, "0")}`;
    const solicitanteId = idUsuario(t.solicitante);
    const solicitante = await db.usuario.findUniqueOrThrow({
      where: { id: solicitanteId },
      select: { sector: { select: { nombre: true } } },
    });
    const paso = ORDEN_ESTADOS.indexOf(t.estado);
    const creado = haceMin(t.hace);
    const clasificado = paso >= 1 ? haceMin(t.hace - 2) : null;
    const resuelto = t.resueltoEn !== undefined && paso >= 3 ? haceMin(t.hace - t.resueltoEn) : null;
    const cerrado = paso >= 4 && resuelto ? new Date(resuelto.getTime() + 1440 * 60_000) : null;
    const sla = horas[t.prioridad];

    const comentarios: { tipo: "PUBLICO" | "INTERNO" | "SISTEMA"; autorId?: string; contenido: string; createdAt: Date }[] = [
      { tipo: "PUBLICO", autorId: solicitanteId, contenido: t.descripcion, createdAt: creado },
    ];
    if (clasificado) {
      comentarios.push({
        tipo: "SISTEMA",
        contenido: `Ticket clasificado como ${TIPO_NOMBRE[t.tipo]} · ${CATEGORIA_CORTA[t.categoria]} con prioridad ${PRIORIDAD_NOMBRE[t.prioridad]}. Asignado a Kevin Quispe (Soporte TI). SLA de resolución: ${sla} horas.`,
        createdAt: clasificado,
      });
    }
    if (t.numero === 142) {
      comentarios.push(
        { tipo: "PUBLICO", autorId: soporte, contenido: "Hola Lucía, estamos revisando. Los registros están guardados de forma segura en la tablet, no se perderán. ¿Podrías confirmarme si la tablet tiene señal 4G en este momento?", createdAt: haceMin(t.hace - 28) },
        { tipo: "INTERNO", autorId: soporte, contenido: "Se identificó un token de sesión vencido en el dispositivo TAB-B02. Se forzará el cierre de sesión remoto y nuevo inicio.", createdAt: haceMin(t.hace - 53) },
      );
    } else if (paso >= 2) {
      comentarios.push({ tipo: "SISTEMA", contenido: "Diagnóstico iniciado por Kevin Quispe.", createdAt: haceMin(t.hace - 10) });
    }
    if (resuelto) {
      comentarios.push({
        tipo: "SISTEMA",
        contenido: `Ticket marcado como resuelto por Kevin Quispe. Tiempo de resolución: ${duracion(t.resueltoEn!)} (${t.resueltoEn! <= sla * 60 ? "dentro" : "fuera"} del SLA).`,
        createdAt: resuelto,
      });
    }
    if (cerrado) comentarios.push({ tipo: "SISTEMA", contenido: `Ticket cerrado por ${t.solicitante}.`, createdAt: cerrado });

    const ticket = await db.ticket.create({
      data: {
        codigo,
        asunto: t.asunto,
        descripcion: t.descripcion,
        tipo: t.tipo,
        categoria: t.categoria,
        prioridad: t.prioridad,
        impacto: paso >= 1 ? t.prioridad : null,
        estado: t.estado,
        equipoAfectado: t.equipo,
        ubicacion: solicitante.sector ? `${solicitante.sector.nombre} · Fundo Villa Alegre` : null,
        solicitanteId,
        asignadoId: paso >= 1 ? soporte : null,
        slaVenceAt: new Date(creado.getTime() + sla * 3_600_000),
        clasificadoAt: clasificado,
        resueltoAt: resuelto,
        cerradoAt: cerrado,
        createdAt: creado,
        comentarios: { create: comentarios },
      },
    });
    await db.auditoria.create({
      data: { usuarioId: solicitanteId, accion: "CREAR", entidad: "ticket", entidadId: ticket.id, detalle: { codigo }, createdAt: creado },
    });
    if (paso <= 2) {
      await db.notificacion.create({
        data: {
          usuarioId: soporte, tipo: "TICKET", titulo: `Nuevo ticket ${codigo} · prioridad ${PRIORIDAD_NOMBRE[t.prioridad].toLowerCase()}`,
          mensaje: t.asunto, enlace: `/mesa-de-ayuda/${codigo.slice(1)}`, createdAt: creado,
        },
      });
    }
  }
}

/** Avisos del panel general: ticket en atención, atención sin cerrar y respaldo diario. */
async function sembrarAvisos(idUsuario: (nombre: string) => string, haceMin: (minutos: number) => Date) {
  const admin = idUsuario("María Torres");
  const jefe = idUsuario("Jorge Ramos");
  const soporte = idUsuario("Kevin Quispe");
  const respaldo = new Date(`${hoy}T03:00:00-05:00`);
  const respaldoAt = respaldo.getTime() < Date.now() ? respaldo : new Date(respaldo.getTime() - 86_400_000);

  await db.notificacion.createMany({
    data: [
      { usuarioId: admin, tipo: "TICKET", titulo: "Ticket TI #T-0142 en atención", mensaje: "Error al sincronizar tablet de campo", enlace: "/mesa-de-ayuda/T-0142", createdAt: haceMin(60) },
      ...[admin, jefe].map((usuarioId) => ({
        usuarioId, tipo: "ATENCION_PENDIENTE" as const, titulo: "AT-1291 sin cerrar", mensaje: "Mantenimiento pendiente desde 07:45",
        enlace: "/historial?atencion=AT-1291", createdAt: haceMin(120),
      })),
      ...[admin, soporte].map((usuarioId) => ({
        usuarioId, tipo: "RESPALDO" as const, titulo: "Copia de seguridad completada", mensaje: "Respaldo diario de la base de datos",
        enlace: null, leida: true, createdAt: respaldoAt,
      })),
    ],
  });
}

// ---------------------------------------------------------------------
//  Carga
// ---------------------------------------------------------------------

async function main() {
  console.log(`Día de referencia ${DIA_REFERENCIA} → ${hoy} (${desplazamiento} días)`);
  await limpiar();
  await prepararBucket();

  // Fundo, sectores y lotes
  const fundo = await db.fundo.create({ data: { nombre: "Fundo Villa Alegre", ubicacion: "Virú, La Libertad" } });
  const sectorPorNombre = new Map<string, string>();
  const lotePorClave = new Map<string, string>();
  for (const [s, nombre] of sectores.entries()) {
    const sector = await db.sector.create({ data: { nombre, fundoId: fundo.id } });
    sectorPorNombre.set(nombre, sector.id);
    for (let l = 0; l < 5; l++) {
      const numero = String(l + 1).padStart(2, "0");
      const lote = await db.lote.create({
        data: {
          codigo: `Lote ${numero}`,
          cultivo: "Arándano",
          variedad: variedades[(s + l) % 3],
          areaHa: new Prisma.Decimal(2 + ((s + l) % 4) * 0.5),
          sectorId: sector.id,
        },
      });
      lotePorClave.set(`${nombre}|${numero}`, lote.id);
    }
  }

  // Usuarios (Auth + tabla usuarios)
  const usuarioPorNombre = new Map<string, string>();
  for (const u of usuarios) {
    const email = `${u.usuario}@${DOMINIO}`;
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { usuario: u.usuario },
      ban_duration: u.activo === false ? "876000h" : undefined,
    });
    if (error) throw error;
    const creado = await db.usuario.create({
      data: {
        authId: data.user.id,
        nombres: u.nombres,
        apellidos: u.apellidos,
        usuario: u.usuario,
        email,
        rol: u.rol,
        activo: u.activo ?? true,
        ultimoAcceso: instante(u.ultimoAcceso),
        sectorId: u.sector ? sectorPorNombre.get(u.sector) : undefined,
      },
    });
    usuarioPorNombre.set(`${u.nombres} ${u.apellidos}`, creado.id);
    await db.auditoria.create({
      data: { usuarioId: creado.id, accion: "LOGIN", entidad: "usuario", entidadId: creado.id, createdAt: instante(u.ultimoAcceso) },
    });
  }
  const idUsuario = (nombre: string) => {
    const id = usuarioPorNombre.get(nombre);
    if (!id) throw new Error(`Usuario no encontrado: ${nombre}`);
    return id;
  };
  const almacen = idUsuario("Ana Quispe");
  const jefe = idUsuario("Jorge Ramos");

  // Trabajadores y tipos de atención
  const trabajadorIds: string[] = [];
  for (const [i, nombreCompleto] of trabajadores.entries()) {
    const [nombres, ...apellidos] = nombreCompleto.split(" ");
    const t = await db.trabajador.create({
      data: { codigo: `TRB-${String(i + 1).padStart(3, "0")}`, nombres, apellidos: apellidos.join(" ") },
    });
    trabajadorIds.push(t.id);
  }
  const tipoPorClave = new Map<TipoAtencionClave, string>();
  for (const t of tiposAtencion) {
    const tipo = await db.tipoAtencion.create({ data: { nombre: t.nombre, icono: t.icono } });
    tipoPorClave.set(t.clave, tipo.id);
  }

  // Categorías e insumos (el stock se ajusta al final con los movimientos)
  const insumoPorCodigo = new Map<string, { id: string; datos: InsumoSemilla }>();
  for (const datos of insumos) {
    const categoria = await db.categoriaInsumo.upsert({
      where: { nombre: datos.categoria },
      update: {},
      create: { nombre: datos.categoria },
    });
    const insumo = await db.insumo.create({
      data: {
        codigo: datos.codigo,
        nombre: datos.nombre,
        categoriaId: categoria.id,
        unidad: datos.unidad,
        stockMinimo: new Prisma.Decimal(datos.stockMinimo),
        capacidad: new Prisma.Decimal(datos.capacidad),
        ubicacion: datos.ubicacion,
        createdAt: instante("2026-02-20T08:00"),
      },
    });
    insumoPorCodigo.set(datos.codigo, { id: insumo.id, datos });
  }

  await db.politicaSla.createMany({ data: politicasSla });

  // Atenciones (de la más antigua a la más reciente para que los correlativos sigan la fecha)
  const cronologicas = [...atencionesSemilla].reverse();
  type Movimiento = { insumo: string; fecha: string; cantidad: number; tipo: "ENTRADA" | "SALIDA"; referencia: string; consumoDetalleId?: string; usuarioId: string };
  const movimientos: Movimiento[] = insumos.map((i) => ({
    insumo: i.codigo, fecha: i.ingreso.fecha, cantidad: i.ingreso.cantidad, tipo: "ENTRADA", referencia: `Guía ${i.ingreso.guia}`, usuarioId: almacen,
  }));
  let numeroConsumo = 0;

  for (const [i, a] of cronologicas.entries()) {
    const loteId = lotePorClave.get(`${a.sector}|${a.lote}`)!;
    const responsableId = idUsuario(a.responsable);
    const inicio = a.fecha.slice(11, 16);
    const terminada = a.estado === "COMPLETADA" || a.estado === "EN_REVISION";
    const fin = a.codigo === "AT-1294" ? "11:15" : sumarMinutos(a.fecha, 60 + (i % 5) * 15).slice(11, 16);
    const validada = a.estado === "COMPLETADA";
    const validacion = a.codigo === "AT-1294" ? "2026-05-16T11:30" : sumarMinutos(a.fecha, 120 + (i % 4) * 20);
    const cuadrilla = a.codigo === "AT-1294" ? 6 : 3 + (i % 4);

    const atencion = await db.atencion.create({
      data: {
        codigo: a.codigo,
        fecha: soloFecha(a.fecha),
        horaInicio: hora(inicio),
        horaFin: terminada ? hora(fin) : null,
        tipoId: tipoPorClave.get(a.tipo)!,
        loteId,
        responsableId,
        areaTrabajadaHa: new Prisma.Decimal(a.codigo === "AT-1294" ? 2.5 : 1.5 + (i % 4) * 0.5),
        descripcion:
          descripcionesAtencion[a.codigo] ??
          `${a.labor} en el lote ${a.lote} del ${a.sector} según el programa de la campaña.`,
        estado: a.estado,
        registradoPorId: responsableId,
        validadoPorId: validada ? jefe : null,
        validadoAt: validada ? instante(validacion) : null,
        origen: i % 3 === 0 ? "MOVIL" : "WEB",
        createdAt: instante(a.fecha),
        trabajadores: {
          create: Array.from({ length: cuadrilla }, (_, k) => ({
            trabajadorId: trabajadorIds[(a.codigo === "AT-1294" ? k : i + k) % trabajadorIds.length],
          })),
        },
      },
    });

    await db.auditoria.create({
      data: { usuarioId: responsableId, accion: "CREAR", entidad: "atencion", entidadId: atencion.id, detalle: { codigo: a.codigo }, createdAt: instante(a.fecha) },
    });
    if (validada) {
      await db.auditoria.create({
        data: { usuarioId: jefe, accion: "VALIDAR", entidad: "atencion", entidadId: atencion.id, detalle: { codigo: a.codigo }, createdAt: instante(validacion) },
      });
    }

    if (a.insumos.length) {
      numeroConsumo++;
      const entrega = a.codigo === "AT-1294" ? "2026-05-16T09:52" : sumarMinutos(a.fecha, 12);
      const consumo = await db.consumo.create({
        data: {
          codigo: `IN-${String(numeroConsumo).padStart(4, "0")}`,
          atencionId: atencion.id,
          fecha: soloFecha(a.fecha),
          entregadoPorId: almacen,
          registradoPorId: responsableId,
          createdAt: instante(entrega),
          detalles: {
            create: a.insumos.map((u) => ({ insumoId: insumoPorCodigo.get(u.codigo)!.id, cantidad: new Prisma.Decimal(u.cantidad) })),
          },
        },
        include: { detalles: true },
      });
      for (const detalle of consumo.detalles) {
        const codigo = [...insumoPorCodigo.values()].find((v) => v.id === detalle.insumoId)!.datos.codigo;
        movimientos.push({
          insumo: codigo, fecha: entrega, cantidad: Number(detalle.cantidad), tipo: "SALIDA", referencia: a.codigo, consumoDetalleId: detalle.id, usuarioId: almacen,
        });
      }
      await db.auditoria.create({
        data: { usuarioId: responsableId, accion: "CREAR", entidad: "consumo", entidadId: consumo.id, detalle: { codigo: consumo.codigo, atencion: a.codigo }, createdAt: instante(entrega) },
      });
    }

    if (a.codigo === "AT-1294") {
      for (const foto of evidenciasAT1294) {
        const contenido = await readFile(path.join(process.cwd(), "prisma", "seed", "evidencias", foto.archivo));
        const storagePath = `${a.codigo}/${foto.archivo}`;
        const { error } = await supabase.storage.from(BUCKET).upload(storagePath, contenido, { contentType: "image/png", upsert: true });
        if (error) throw error;
        await db.evidencia.create({
          data: {
            atencionId: atencion.id, storagePath, nombreArchivo: foto.archivo, tamanoBytes: contenido.byteLength,
            tomadaAt: instante(foto.tomada), subidaPorId: responsableId, createdAt: instante(foto.tomada),
          },
        });
      }
    }
  }

  // Kardex: se reconstruye hacia atrás desde el stock final. Antes del último ingreso del diseño
  // se agregan compras cada vez que el saldo superaría la capacidad del almacén; lo que queda
  // al inicio es el inventario inicial.
  type Compra = { insumo: string; fecha: string; cantidad: number };
  const compras: Compra[] = [];
  const kardexPorInsumo = new Map<string, Movimiento[]>();
  const iniciales = new Map<string, number>();
  for (const { datos } of insumoPorCodigo.values()) {
    const salidas = movimientos.filter((m) => m.insumo === datos.codigo && m.tipo === "SALIDA").sort((x, y) => x.fecha.localeCompare(y.fecha));
    const entrada = movimientos.find((m) => m.insumo === datos.codigo && m.tipo === "ENTRADA")!;
    const despues = salidas.filter((m) => m.fecha >= entrada.fecha);
    const antes = salidas.filter((m) => m.fecha < entrada.fecha);
    const consumoDespues = despues.reduce((t, m) => t + m.cantidad, 0);
    entrada.cantidad = Math.min(entrada.cantidad, datos.stockFinal + consumoDespues);
    let saldo = datos.stockFinal + consumoDespues - entrada.cantidad;
    const lote = Math.round((datos.capacidad * 0.6) / 10) * 10;
    for (const m of [...antes].reverse()) {
      if (saldo + m.cantidad > datos.capacidad && saldo > 0) {
        const cantidad = Math.min(saldo, lote);
        compras.push({ insumo: datos.codigo, fecha: sumarMinutos(m.fecha, 1), cantidad });
        saldo -= cantidad;
      }
      saldo += m.cantidad;
    }
    iniciales.set(datos.codigo, Math.round(saldo * 100) / 100);
    kardexPorInsumo.set(datos.codigo, [entrada, ...salidas]);
  }
  compras.sort((x, y) => x.fecha.localeCompare(y.fecha));
  for (const [n, c] of compras.entries()) {
    kardexPorInsumo.get(c.insumo)!.push({
      insumo: c.insumo, fecha: c.fecha, cantidad: c.cantidad, tipo: "ENTRADA", referencia: `Guía GR-${String(20 + n).padStart(4, "0")}`, usuarioId: almacen,
    });
  }

  const ahora = new Date();
  const haceMin = (minutos: number) => new Date(ahora.getTime() - minutos * 60_000);

  for (const { id, datos } of insumoPorCodigo.values()) {
    const propios = kardexPorInsumo.get(datos.codigo)!.sort((x, y) => x.fecha.localeCompare(y.fecha));
    let saldo = iniciales.get(datos.codigo)!;
    await db.movimientoStock.create({
      data: {
        insumoId: id, tipo: "AJUSTE", cantidad: new Prisma.Decimal(saldo), stockResultante: new Prisma.Decimal(saldo),
        referencia: "Inventario inicial", usuarioId: almacen, fecha: instante("2026-02-27T07:00"),
      },
    });
    await db.movimientoStock.createMany({
      data: propios.map((m) => {
        saldo = Math.round((saldo + (m.tipo === "ENTRADA" ? m.cantidad : -m.cantidad)) * 100) / 100;
        if (saldo < 0) throw new Error(`Saldo negativo en ${datos.codigo} (${m.fecha})`);
        return {
          insumoId: id, tipo: m.tipo, cantidad: new Prisma.Decimal(m.cantidad), stockResultante: new Prisma.Decimal(saldo),
          referencia: m.referencia, consumoDetalleId: m.consumoDetalleId, usuarioId: m.usuarioId, fecha: instante(m.fecha),
        };
      }),
    });
    if (Math.abs(saldo - datos.stockFinal) > 0.01) throw new Error(`Stock final de ${datos.codigo}: ${saldo} ≠ ${datos.stockFinal}`);
    await db.insumo.update({ where: { id }, data: { stockActual: new Prisma.Decimal(saldo) } });

    if (saldo < datos.stockMinimo) {
      await db.solicitudReposicion.create({
        data: { insumoId: id, cantidadSugerida: new Prisma.Decimal(datos.capacidad - saldo), createdAt: haceMin(15) },
      });
      const destinatarios = await db.usuario.findMany({ where: { rol: { in: ["ALMACEN", "ADMINISTRADOR"] }, activo: true } });
      const abreviatura = { KG: "kg", L: "L", UND: "und", PARES: "pares" }[datos.unidad];
      await db.notificacion.createMany({
        data: destinatarios.map((d) => ({
          usuarioId: d.id,
          tipo: "STOCK_BAJO" as const,
          titulo: `Stock bajo: ${datos.nombre}`,
          mensaje: `Quedan ${saldo} ${abreviatura} · mínimo ${datos.stockMinimo} ${abreviatura}`,
          enlace: "/stock",
          createdAt: haceMin(datos.codigo === "INS-001" ? 15 : 25),
        })),
      });
    }
  }

  await sembrarMesaDeAyuda(idUsuario, haceMin);
  await sembrarAvisos(idUsuario, haceMin);

  const totales = {
    usuarios: await db.usuario.count(),
    atenciones: await db.atencion.count(),
    consumos: await db.consumo.count(),
    movimientos: await db.movimientoStock.count(),
    evidencias: await db.evidencia.count(),
    tickets: await db.ticket.count(),
  };
  console.log("Carga completa:", totales);
  console.log(`Usuarios de prueba: <usuario>@${DOMINIO} · contraseña: ${process.env.SEED_PASSWORD ? "(SEED_PASSWORD)" : PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
