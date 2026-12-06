"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

/** Soluciones rápidas a los problemas más frecuentes, antes de registrar un ticket. */
const ARTICULOS = [
  {
    titulo: "Los registros quedan pendientes de sincronizar",
    pasos:
      "Los registros se guardan en el equipo y no se pierden. Verifica la señal, abre la aplicación con conexión y espera unos minutos. Si siguen pendientes, reporta una incidencia de sincronización.",
  },
  {
    titulo: "No puedo ingresar al sistema",
    pasos:
      "Revisa que el usuario esté bien escrito y que Bloq Mayús esté desactivado. Desde la pantalla de inicio puedes usar «¿Olvidaste tu contraseña?» para que Soporte TI la restablezca.",
  },
  {
    titulo: "Un reporte no se descarga",
    pasos:
      "En Reportes, «Exportar Excel» descarga un archivo CSV y «Descargar PDF» abre la impresión del navegador: elige «Guardar como PDF» como destino.",
  },
  {
    titulo: "Necesito un usuario o cambiar permisos",
    pasos: "Registra una solicitud de la categoría «Usuarios y permisos» indicando el nombre, el cargo y el sector de la persona.",
  },
  {
    titulo: "Falta un insumo en el catálogo",
    pasos: "Registra una solicitud de la categoría «Catálogo de insumos» con el nombre comercial, la presentación y la unidad de medida.",
  },
];

export function KnowledgeBaseButton() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setAbierto(true)}>
        Base de conocimiento
      </Button>
      <Dialog
        open={abierto}
        onClose={() => setAbierto(false)}
        title="Base de conocimiento"
        description="Soluciones a los problemas más frecuentes"
      >
        <ul className="flex flex-col gap-3">
          {ARTICULOS.map((a) => (
            <li key={a.titulo} className="flex flex-col gap-1 rounded-[10px] border border-border-default px-3.5 py-3">
              <span className="text-small-medium text-text-primary">{a.titulo}</span>
              <span className="text-small-regular text-text-secondary">{a.pasos}</span>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
