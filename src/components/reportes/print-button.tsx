"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Abre el diálogo de impresión del navegador para guardar el reporte como PDF. */
export function PrintButton({ children }: { children: string }) {
  return (
    <Button variant="secondary" icon={Download} onClick={() => window.print()}>
      {children}
    </Button>
  );
}
