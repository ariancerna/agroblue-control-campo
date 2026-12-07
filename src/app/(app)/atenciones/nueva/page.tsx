import type { Metadata } from "next";
import { NewAttentionWizard } from "@/components/movil/new-attention-wizard";
import { requerirPermiso } from "@/lib/auth";
import { catalogosAtencion } from "@/lib/data/catalogos";
import { almacenerosActivos, insumosDisponibles } from "@/lib/data/insumos";
import { db } from "@/lib/db";
import { hoyIso, partesLocales } from "@/lib/fechas";
import { puedeEditar } from "@/lib/permisos";

export const metadata: Metadata = { title: "Nueva atención · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

/** Registro guiado desde el celular: atención → insumos utilizados → confirmación. */
export default async function NuevaAtencionPage() {
  const user = await requerirPermiso("atenciones", "edita");
  const registraInsumos = puedeEditar(user.rol, "insumos");

  const [catalogos, insumos, almaceneros, sector] = await Promise.all([
    catalogosAtencion(),
    registraInsumos ? insumosDisponibles() : [],
    registraInsumos ? almacenerosActivos() : [],
    user.sectorId ? db.sector.findUnique({ where: { id: user.sectorId }, select: { nombre: true } }) : null,
  ]);

  // Por defecto, el primer lote del sector asignado al usuario.
  const loteInicial = (catalogos.lotes.find((l) => l.sector === sector?.nombre) ?? catalogos.lotes[0])?.id ?? "";
  const ahora = partesLocales(new Date());

  return (
    <NewAttentionWizard
      usuarioId={user.id}
      tipos={catalogos.tipos}
      lotes={catalogos.lotes}
      responsables={catalogos.responsables}
      // Supervisores y jefes de campo registran a su nombre; los demás eligen al responsable.
      responsableInicial={catalogos.responsables.some((r) => r.id === user.id) ? user.id : ""}
      loteInicial={loteInicial}
      fechaHoraInicial={`${hoyIso()}T${ahora.hora}`}
      insumos={insumos.map((i) => ({ id: i.id, nombre: i.nombre, unidad: i.unidad, stockActual: i.stockActual, stockMinimo: i.stockMinimo }))}
      almaceneros={almaceneros}
      registraInsumos={registraInsumos}
    />
  );
}

