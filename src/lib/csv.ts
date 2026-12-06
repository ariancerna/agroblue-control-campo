/** Arma un archivo CSV (separado por ";" y con BOM para que Excel respete las tildes). */
export function aCsv(encabezados: string[], filas: (string | number | null | undefined)[][]): string {
  const celda = (v: string | number | null | undefined) => {
    const texto = v === null || v === undefined ? "" : String(v);
    return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const lineas = [encabezados, ...filas].map((fila) => fila.map(celda).join(";"));
  return `\uFEFF${lineas.join("\r\n")}\r\n`;
}

/** Respuesta HTTP de descarga de un CSV. */
export function respuestaCsv(nombreArchivo: string, contenido: string): Response {
  return new Response(contenido, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
      "Cache-Control": "no-store",
    },
  });
}
