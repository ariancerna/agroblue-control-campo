// Atenciones de ejemplo del Fundo Villa Alegre para la carga inicial (seed).
// Las fechas están en hora local y se trasladan al día actual al sembrar.

export type TipoAtencionClave =
  | "fertilizacion"
  | "riego"
  | "fitosanitario"
  | "cosecha"
  | "mantenimiento"
  | "otro";

export type EstadoAtencion = "BORRADOR" | "PENDIENTE" | "EN_PROCESO" | "EN_REVISION" | "COMPLETADA";

/** `codigo` es el código del insumo en el catálogo (INS-001…). */
export type InsumoUsado = { codigo: string; cantidad: number };

export type AtencionHistorial = {
  codigo: string;
  /** Fecha y hora local en formato ISO sin zona: "2026-05-16T09:40". */
  fecha: string;
  tipo: TipoAtencionClave;
  labor: string;
  sector: string;
  lote: string;
  responsable: string;
  insumos: InsumoUsado[];
  estado: EstadoAtencion;
};

type Fila = Omit<AtencionHistorial, "codigo"> & { numero: number };

const urea = (cantidad: number) => ({ codigo: "INS-001", cantidad });
const sulfatoK = (cantidad: number) => ({ codigo: "INS-002", cantidad });
const acFosforico = (cantidad: number) => ({ codigo: "INS-003", cantidad });
const nitratoCa = (cantidad: number) => ({ codigo: "INS-004", cantidad });
const fungicida = (cantidad: number) => ({ codigo: "INS-005", cantidad });
const quelatoZn = (cantidad: number) => ({ codigo: "INS-007", cantidad });
const npk = (cantidad: number) => ({ codigo: "INS-008", cantidad });

/** Registros fijos (los más recientes del Sector A y los del panel de hoy). */
const fijas: Fila[] = [
  { numero: 1294, fecha: "2026-05-16T09:40", tipo: "fertilizacion", labor: "Aplicación nitrogenada", sector: "Sector A", lote: "03", responsable: "Carlos Mendoza", insumos: [urea(25), sulfatoK(10), acFosforico(2)], estado: "COMPLETADA" },
  { numero: 1293, fecha: "2026-05-16T08:55", tipo: "riego", labor: "Riego por goteo", sector: "Sector B", lote: "02", responsable: "Lucía Rojas", insumos: [], estado: "EN_PROCESO" },
  { numero: 1292, fecha: "2026-05-16T08:20", tipo: "fitosanitario", labor: "Control de oídio", sector: "Sector C", lote: "01", responsable: "Pedro Salas", insumos: [fungicida(4)], estado: "COMPLETADA" },
  { numero: 1291, fecha: "2026-05-16T07:45", tipo: "mantenimiento", labor: "Reparación de mangueras", sector: "Sector A", lote: "04", responsable: "Carlos Mendoza", insumos: [], estado: "PENDIENTE" },
  { numero: 1290, fecha: "2026-05-15T16:10", tipo: "fertilizacion", labor: "Fertirriego potásico", sector: "Sector A", lote: "01", responsable: "Lucía Rojas", insumos: [sulfatoK(18)], estado: "COMPLETADA" },
  { numero: 1286, fecha: "2026-05-15T08:30", tipo: "fertilizacion", labor: "Corrección de pH", sector: "Sector A", lote: "04", responsable: "Carlos Mendoza", insumos: [acFosforico(3)], estado: "COMPLETADA" },
  { numero: 1281, fecha: "2026-05-14T10:05", tipo: "fertilizacion", labor: "Aplicación foliar", sector: "Sector A", lote: "02", responsable: "Pedro Salas", insumos: [quelatoZn(1.5)], estado: "PENDIENTE" },
  { numero: 1277, fecha: "2026-05-13T07:50", tipo: "fertilizacion", labor: "Aplicación nitrogenada", sector: "Sector A", lote: "03", responsable: "Lucía Rojas", insumos: [urea(22)], estado: "COMPLETADA" },
  { numero: 1270, fecha: "2026-05-12T15:20", tipo: "fertilizacion", labor: "Fertirriego NPK", sector: "Sector A", lote: "05", responsable: "Carlos Mendoza", insumos: [npk(30)], estado: "COMPLETADA" },
  { numero: 1266, fecha: "2026-05-12T09:00", tipo: "fertilizacion", labor: "Aplicación de calcio", sector: "Sector A", lote: "01", responsable: "Pedro Salas", insumos: [nitratoCa(12)], estado: "EN_REVISION" },
  { numero: 1259, fecha: "2026-05-10T08:15", tipo: "fertilizacion", labor: "Aplicación nitrogenada", sector: "Sector A", lote: "04", responsable: "Lucía Rojas", insumos: [urea(25)], estado: "COMPLETADA" },
];

const supervisores = ["Carlos Mendoza", "Lucía Rojas", "Pedro Salas"];
const lotesNumero = ["01", "02", "03", "04", "05"];

const laboresFertilizacion = [
  { labor: "Aplicación nitrogenada", insumo: (i: number) => urea(20 + (i % 9)) },
  { labor: "Fertirriego potásico", insumo: (i: number) => sulfatoK(14 + (i % 7)) },
  { labor: "Corrección de pH", insumo: (i: number) => acFosforico(2 + (i % 3)) },
  { labor: "Aplicación foliar", insumo: (i: number) => quelatoZn(1 + (i % 3) * 0.5) },
  { labor: "Fertirriego NPK", insumo: (i: number) => npk(25 + (i % 4) * 5) },
  { labor: "Aplicación de calcio", insumo: (i: number) => nitratoCa(10 + (i % 5)) },
];

const otrasLabores: { tipo: TipoAtencionClave; labor: string; insumo?: (i: number) => InsumoUsado }[] = [
  { tipo: "riego", labor: "Riego por goteo" },
  { tipo: "fitosanitario", labor: "Control de oídio", insumo: (i) => fungicida(3 + (i % 3)) },
  { tipo: "cosecha", labor: "Cosecha manual" },
  { tipo: "mantenimiento", labor: "Limpieza de canales" },
  { tipo: "riego", labor: "Lavado de líneas", insumo: (i) => acFosforico(2 + (i % 2)) },
  { tipo: "fitosanitario", labor: "Monitoreo de plagas" },
  { tipo: "fertilizacion", labor: "Fertirriego NPK", insumo: (i) => npk(25 + (i % 4) * 5) },
  { tipo: "mantenimiento", labor: "Poda de formación" },
];

const otrosSectores = ["Sector B", "Sector C", "Sector D"];

// La jornada de campo va de 06:00 a 18:00; las horas de los registros intermedios
// se reparten de forma proporcional entre dos registros conocidos.
const INICIO_JORNADA = 6 * 60;
const MINUTOS_JORNADA = 12 * 60;
const DIA_BASE = Date.UTC(2026, 4, 1);

function aMinutosDeJornada(fecha: string): number {
  const [dia, hora] = fecha.split("T");
  const [y, m, d] = dia.split("-").map(Number);
  const [hh, mm] = hora.split(":").map(Number);
  const indiceDia = Math.round((Date.UTC(y, m - 1, d) - DIA_BASE) / 86_400_000);
  return indiceDia * MINUTOS_JORNADA + (hh * 60 + mm - INICIO_JORNADA);
}

function desdeMinutosDeJornada(valor: number): string {
  const redondeado = Math.round(valor / 5) * 5;
  const indiceDia = Math.floor(redondeado / MINUTOS_JORNADA);
  const minutos = INICIO_JORNADA + (redondeado - indiceDia * MINUTOS_JORNADA);
  const fecha = new Date(DIA_BASE + indiceDia * 86_400_000);
  const dd = String(fecha.getUTCDate()).padStart(2, "0");
  const mes = String(fecha.getUTCMonth() + 1).padStart(2, "0");
  const hh = String(Math.floor(minutos / 60)).padStart(2, "0");
  const mm = String(minutos % 60).padStart(2, "0");
  return `${fecha.getUTCFullYear()}-${mes}-${dd}T${hh}:${mm}`;
}

const NUMERO_MAS_ANTIGUO = 1199;
const FIN_PERIODO = "2026-05-01T06:30";

/**
 * Entre AT-1258 y AT-1199 dos de cada tres registros son fertilizaciones del
 * Sector A, y de ellas cuatro siguen pendientes.
 */
function generarFila(numero: number, fecha: string): Fila {
  const i = 1294 - numero;
  const sectorAFertilizacion = numero < 1259 && (1258 - numero) % 3 !== 2;

  if (sectorAFertilizacion) {
    const { labor, insumo } = laboresFertilizacion[i % laboresFertilizacion.length];
    return {
      numero,
      fecha,
      tipo: "fertilizacion",
      labor,
      sector: "Sector A",
      lote: lotesNumero[i % lotesNumero.length],
      responsable: supervisores[i % supervisores.length],
      insumos: [insumo(i)],
      estado: [1251, 1236, 1219, 1204].includes(numero) ? "PENDIENTE" : "COMPLETADA",
    };
  }

  const { tipo, labor, insumo } = otrasLabores[i % otrasLabores.length];
  return {
    numero,
    fecha,
    tipo,
    labor,
    sector: tipo === "fertilizacion" ? otrosSectores[i % 3] : [...otrosSectores, "Sector A"][i % 4],
    lote: lotesNumero[(i + 2) % lotesNumero.length],
    responsable: supervisores[(i + 1) % supervisores.length],
    insumos: insumo ? [insumo(i)] : [],
    estado: i % 11 === 0 ? "EN_PROCESO" : "COMPLETADA",
  };
}

const NUMERO_PRIMERO = 900;
const INICIO_ANTIGUAS = "2026-04-30T17:30";
const FIN_ANTIGUAS = "2026-03-02T06:30";

/**
 * Registros anteriores a mayo: reparto aproximado de 38 % fertilización, 26 % riego,
 * 18 % fitosanitario, 10 % cosecha y 8 % mantenimiento, y más carga en el Sector A.
 */
function generarFilaAntigua(numero: number, fecha: string): Fila {
  const i = 1294 - numero;
  const t = (i * 37) % 50;
  const s = (i * 13) % 100;
  const sector = s < 35 ? "Sector A" : s < 62 ? "Sector B" : s < 83 ? "Sector C" : "Sector D";
  const base = {
    numero,
    fecha,
    sector,
    lote: lotesNumero[i % lotesNumero.length],
    responsable: supervisores[i % supervisores.length],
    estado: (i % 29 === 0 ? "EN_REVISION" : "COMPLETADA") as EstadoAtencion,
  };
  if (t < 19) {
    const { labor, insumo } = laboresFertilizacion[i % laboresFertilizacion.length];
    return { ...base, tipo: "fertilizacion", labor, insumos: [insumo(i)] };
  }
  if (t < 32) return { ...base, tipo: "riego", labor: i % 3 === 0 ? "Lavado de líneas" : "Riego por goteo", insumos: i % 3 === 0 ? [acFosforico(2 + (i % 2))] : [] };
  if (t < 41) return { ...base, tipo: "fitosanitario", labor: i % 2 ? "Control de oídio" : "Monitoreo de plagas", insumos: i % 2 ? [fungicida(3 + (i % 3))] : [] };
  if (t < 46) return { ...base, tipo: "cosecha", labor: "Cosecha manual", insumos: [] };
  return { ...base, tipo: "mantenimiento", labor: i % 2 ? "Limpieza de canales" : "Poda de formación", insumos: [] };
}

function construirHistorial(): AtencionHistorial[] {
  const anclas = new Map(fijas.map((fila) => [fila.numero, fila]));
  const filas: Fila[] = [];
  let anterior = fijas[0];

  for (let numero = anterior.numero; numero >= NUMERO_MAS_ANTIGUO; numero--) {
    const ancla = anclas.get(numero);
    if (ancla) {
      filas.push(ancla);
      anterior = ancla;
      continue;
    }

    const siguiente =
      fijas.find((fila) => fila.numero < numero) ?? { numero: NUMERO_MAS_ANTIGUO - 1, fecha: FIN_PERIODO };
    const avance = (anterior.numero - numero) / (anterior.numero - siguiente.numero);
    const desde = aMinutosDeJornada(anterior.fecha);
    const hasta = aMinutosDeJornada(siguiente.fecha);
    filas.push(generarFila(numero, desdeMinutosDeJornada(desde + (hasta - desde) * avance)));
  }

  // Meses anteriores: mezcla equilibrada de labores y sectores para los reportes comparativos.
  const desde = aMinutosDeJornada(INICIO_ANTIGUAS);
  const hasta = aMinutosDeJornada(FIN_ANTIGUAS);
  const cantidad = NUMERO_MAS_ANTIGUO - NUMERO_PRIMERO;
  for (let numero = NUMERO_MAS_ANTIGUO - 1; numero >= NUMERO_PRIMERO; numero--) {
    const avance = (NUMERO_MAS_ANTIGUO - 1 - numero) / cantidad;
    filas.push(generarFilaAntigua(numero, desdeMinutosDeJornada(desde + (hasta - desde) * avance)));
  }

  return filas.map(({ numero, ...fila }) => ({ codigo: `AT-${String(numero).padStart(4, "0")}`, ...fila }));
}

export const atencionesSemilla = construirHistorial();

/** Día que el diseño toma como "hoy"; al sembrar se traslada a la fecha actual. */
export const DIA_REFERENCIA = "2026-05-16";
