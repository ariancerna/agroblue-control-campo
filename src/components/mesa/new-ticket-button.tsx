"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { NewTicketForm } from "./new-ticket-form";

/** Abre el formulario de un ticket nuevo en una ventana, sobre la lista de tickets. */
export function NewTicketButton() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button icon={Plus} onClick={() => setAbierto(true)}>
        Nuevo ticket
      </Button>
      <Dialog
        open={abierto}
        onClose={() => setAbierto(false)}
        title="Reportar un problema"
        description="Soporte TI responde según la prioridad"
      >
        <NewTicketForm onCancel={() => setAbierto(false)} />
      </Dialog>
    </>
  );
}
