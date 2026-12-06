import type { NextRequest } from "next/server";
import { auditar, validarPermiso } from "@/lib/auth";
import { aCsv, respuestaCsv } from "@/lib/csv";
import { exportarHistorial, leerFiltros } from "@/lib/data/historial";
import { estadoAtencion } from "@/lib/status";

export async function GET(request: NextRequest) {
  const permiso = await validarPermiso("historial", "lectura");
  if (!permiso.ok) return new Response(permiso.error, { status: 403 });

  const filtros = leerFiltros(Object.fromEntries(request.nextUrl.searchParams));
  const filas = await exportarHistorial(filtros);

  await auditar(permiso.usuario.id, "EXPORTAR", "atencion", undefined, {
    filtros: { ...filtros, pagina: undefined },
    filas: filas.length,
  });

  const csv = aCsv(
    ["Código", "Fecha", "Hora inicio", "Hora fin", "Tipo", "Descripción", "Sector", "Lote", "Área (ha)", "Responsable", "Insumos", "Estado", "Origen"],
    filas.map((f) => [
      f.codigo,
      f.fecha,
      f.horaInicio,
      f.horaFin,
      f.tipo,
      f.descripcion,
      f.sector,
      f.lote,
      f.areaHa,
      f.responsable,
      f.insumos,
      estadoAtencion[f.estado].label,
      f.origen === "MOVIL" ? "Móvil" : "Web",
    ]),
  );
  const sufijo = filtros.desde ? `${filtros.desde}_${filtros.hasta}` : "completo";
  return respuestaCsv(`atenciones_${sufijo}.csv`, csv);
}
