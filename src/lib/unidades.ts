import type { UnidadMedida } from "@/generated/prisma/enums";

/** Abreviatura de cada unidad de medida: "25 kg", "1.5 L", "18 pares". */
export const UNIDAD_CORTA: Record<UnidadMedida, string> = {
  KG: "kg",
  L: "L",
  UND: "und",
  PARES: "pares",
};
