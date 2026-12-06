import "server-only";
import { db } from "@/lib/db";
import { siguienteCodigo } from "@/lib/correlativos";
import { ROL_INFO } from "@/lib/roles";

export type LoteOpcion = { id: string; sector: string; nombre: string; cultivo: string };
export type TipoOpcion = { id: string; nombre: string; icono: string };
export type PersonaOpcion = { id: string; nombre: string; cargo: string };
export type TrabajadorOpcion = { id: string; nombre: string };

export type CatalogosAtencion = {
  fundo: string;
  sectores: string[];
  lotes: LoteOpcion[];
  tipos: TipoOpcion[];
  responsables: PersonaOpcion[];
  trabajadores: TrabajadorOpcion[];
};

/** Catálogos para registrar una atención (solo registros activos). */
export async function catalogosAtencion(): Promise<CatalogosAtencion> {
  const [fundo, lotes, tipos, responsables, trabajadores] = await Promise.all([
    db.fundo.findFirst({ select: { nombre: true } }),
    db.lote.findMany({
      orderBy: [{ sector: { nombre: "asc" } }, { codigo: "asc" }],
      select: { id: true, codigo: true, cultivo: true, variedad: true, sector: { select: { nombre: true } } },
    }),
    db.tipoAtencion.findMany({ where: { activo: true }, select: { id: true, nombre: true, icono: true } }),
    db.usuario.findMany({
      where: { activo: true, rol: { in: ["SUPERVISOR", "JEFE_CAMPO"] } },
      orderBy: [{ rol: "desc" }, { nombres: "asc" }],
      select: { id: true, nombres: true, apellidos: true, rol: true },
    }),
    db.trabajador.findMany({
      where: { activo: true },
      orderBy: [{ nombres: "asc" }, { apellidos: "asc" }],
      select: { id: true, nombres: true, apellidos: true },
    }),
  ]);

  // Orden fijo de los tipos, como en el formulario: los nuevos van antes de "Otro".
  const orden = ["Fertilización", "Riego tecnificado", "Control fitosanitario", "Cosecha", "Mantenimiento"];
  const posicion = (nombre: string) => (nombre === "Otro" ? 99 : orden.indexOf(nombre) === -1 ? 50 : orden.indexOf(nombre));

  return {
    fundo: (fundo?.nombre ?? "").replace(/^Fundo\s+/i, ""),
    sectores: [...new Set(lotes.map((l) => l.sector.nombre))],
    lotes: lotes.map((l) => ({
      id: l.id,
      sector: l.sector.nombre,
      nombre: l.codigo,
      cultivo: [l.cultivo, l.variedad].filter(Boolean).join(" "),
    })),
    tipos: tipos.sort((a, b) => posicion(a.nombre) - posicion(b.nombre)),
    responsables: responsables.map((r) => ({
      id: r.id,
      nombre: `${r.nombres} ${r.apellidos}`,
      cargo: ROL_INFO[r.rol].nombre,
    })),
    trabajadores: trabajadores.map((t) => ({ id: t.id, nombre: `${t.nombres} ${t.apellidos}` })),
  };
}

/** Código que recibirá la próxima atención (referencial: se confirma al guardar). */
export async function proximoCodigoAtencion() {
  return siguienteCodigo(db, "atencion");
}
