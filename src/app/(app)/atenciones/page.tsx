import type { Metadata } from "next";
import { AttentionForm, type ValoresAtencion } from "@/components/atenciones/attention-form";
import { Topbar } from "@/components/layout/topbar";
import { requerirPermiso } from "@/lib/auth";
import { catalogosAtencion, proximoCodigoAtencion } from "@/lib/data/catalogos";
import { db } from "@/lib/db";
import { desdeFechaDb, desdeHoraDb, hoyIso, partesLocales } from "@/lib/fechas";
import { puedeEditar } from "@/lib/permisos";
import { BUCKET_EVIDENCIAS, createSupabaseAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Registro de atenciones · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

/** Hora actual de Lima redondeada hacia abajo a múltiplos de 5 minutos, dentro de la jornada. */
function horaSugerida(): string {
  const [h, m] = partesLocales(new Date()).hora.split(":").map(Number);
  if (h < 5) return "05:00";
  if (h >= 19) return "19:00";
  return `${String(h).padStart(2, "0")}:${String(m - (m % 5)).padStart(2, "0")}`;
}

export default async function AtencionesPage({ searchParams }: PageProps<"/atenciones">) {
  const [user, params] = await Promise.all([requerirPermiso("atenciones", "edita"), searchParams]);
  const codigoBorrador = typeof params.borrador === "string" ? params.borrador : null;
  const codigoEditar = typeof params.editar === "string" ? params.editar : null;
  const jefatura = user.rol === "ADMINISTRADOR" || user.rol === "JEFE_CAMPO";

  const [catalogos, proximo, sector, borrador] = await Promise.all([
    catalogosAtencion(),
    proximoCodigoAtencion(),
    user.sectorId ? db.sector.findUnique({ where: { id: user.sectorId }, select: { nombre: true } }) : null,
    codigoBorrador || codigoEditar
      ? db.atencion.findFirst({
          where: codigoEditar
            ? {
                codigo: codigoEditar,
                estado: { notIn: ["BORRADOR", "COMPLETADA"] },
                ...(jefatura ? {} : { registradoPorId: user.id }),
              }
            : { codigo: codigoBorrador!, estado: "BORRADOR", registradoPorId: user.id },
          include: { trabajadores: { select: { trabajadorId: true } }, evidencias: true },
        })
      : null,
  ]);

  let inicial: ValoresAtencion;
  if (borrador) {
    const rutas = borrador.evidencias.map((e) => e.storagePath);
    const { data: firmadas } = rutas.length
      ? await createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS).createSignedUrls(rutas, 60 * 30)
      : { data: [] };
    inicial = {
      atencionId: borrador.id,
      fecha: desdeFechaDb(borrador.fecha),
      hora: desdeHoraDb(borrador.horaInicio),
      tipoId: borrador.tipoId,
      loteId: borrador.loteId,
      responsableId: borrador.responsableId,
      area: borrador.areaTrabajadaHa?.toString() ?? "",
      descripcion: borrador.descripcion,
      trabajadores: borrador.trabajadores.map((t) => t.trabajadorId),
      evidencias: borrador.evidencias.flatMap((e, i) =>
        firmadas?.[i]?.signedUrl ? [{ nombre: e.nombreArchivo, src: firmadas[i].signedUrl }] : [],
      ),
    };
  } else {
    // Los supervisores empiezan en su sector asignado.
    const loteInicial = catalogos.lotes.find((l) => l.sector === sector?.nombre) ?? catalogos.lotes[0];
    inicial = {
      fecha: hoyIso(),
      hora: horaSugerida(),
      tipoId: catalogos.tipos[0]?.id ?? "",
      loteId: loteInicial?.id ?? "",
      responsableId: catalogos.responsables.find((r) => r.id === user.id)?.id ?? catalogos.responsables[0]?.id ?? "",
      area: "",
      descripcion: "",
      trabajadores: [],
      evidencias: [],
    };
  }

  return (
    <>
      <Topbar
        section="Atenciones"
        page={borrador ? (borrador.estado === "BORRADOR" ? "Borrador" : `Editar ${borrador.codigo}`) : "Nueva atención"}
      />

      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <AttentionForm
          key={borrador?.id ?? "nueva"}
          codigo={borrador?.codigo ?? proximo}
          catalogos={catalogos}
          inicial={inicial}
          hoy={hoyIso()}
          siguienteInsumos={puedeEditar(user.rol, "insumos")}
          editando={Boolean(borrador && borrador.estado !== "BORRADOR")}
        />
      </main>
    </>
  );
}
