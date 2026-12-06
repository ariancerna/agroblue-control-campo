import "server-only";
import { Prisma } from "@/generated/prisma/client";

type Cliente = Prisma.TransactionClient;

const TABLAS = {
  atencion: { tabla: "atenciones", prefijo: "AT-", digitos: 4 },
  consumo: { tabla: "consumos", prefijo: "IN-", digitos: 4 },
  ticket: { tabla: "tickets", prefijo: "#T-", digitos: 4 },
  insumo: { tabla: "insumos", prefijo: "INS-", digitos: 3 },
} as const;

export type Correlativo = keyof typeof TABLAS;

/** Siguiente código correlativo: AT-1295, IN-0068, #T-0143, INS-009. */
export async function siguienteCodigo(tx: Cliente, tipo: Correlativo): Promise<string> {
  const { tabla, prefijo, digitos } = TABLAS[tipo];
  const filas = await tx.$queryRawUnsafe<{ maximo: number | null }[]>(
    `SELECT MAX(CAST(SUBSTRING(codigo FROM ${prefijo.length + 1}) AS INTEGER)) AS maximo FROM "${tabla}" WHERE codigo LIKE $1`,
    `${prefijo}%`,
  );
  const siguiente = Number(filas[0]?.maximo ?? 0) + 1;
  return `${prefijo}${String(siguiente).padStart(digitos, "0")}`;
}

/** Reintenta una operación si dos registros simultáneos chocan con el mismo código. */
export async function conReintento<T>(operacion: () => Promise<T>, intentos = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await operacion();
    } catch (error) {
      const codigoDuplicado =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
      if (!codigoDuplicado || i >= intentos) throw error;
    }
  }
}
