import type { LucideIcon } from "lucide-react";
import { ClipboardList, Leaf, LifeBuoy, ShieldCheck, Warehouse } from "lucide-react";
import type { BadgeTone } from "@/components/ui/badge";
import type { Rol } from "@/generated/prisma/enums";

export const ROL_INFO: Record<
  Rol,
  { nombre: string; corto: string; descripcion: string; tono: BadgeTone; icono: LucideIcon }
> = {
  ADMINISTRADOR: { nombre: "Administrador", corto: "Administrador", descripcion: "Acceso total y gestión de usuarios", tono: "brand", icono: ShieldCheck },
  JEFE_CAMPO: { nombre: "Jefe de campo", corto: "Jefe de campo", descripcion: "Supervisa labores y aprueba reportes", tono: "success", icono: Leaf },
  SUPERVISOR: { nombre: "Supervisor de campo", corto: "Supervisor", descripcion: "Registra atenciones e insumos", tono: "info", icono: ClipboardList },
  ALMACEN: { nombre: "Almacén", corto: "Almacén", descripcion: "Controla stock y entregas", tono: "warning", icono: Warehouse },
  SOPORTE_TI: { nombre: "Soporte TI", corto: "Soporte TI", descripcion: "Atiende tickets y respaldos", tono: "neutral", icono: LifeBuoy },
};
