"use client";

import { useState } from "react";
import { History, LogIn, LogOut, Plus, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Rol } from "@/generated/prisma/enums";
import type { EventoAcceso } from "@/lib/data/usuarios";
import { cn } from "@/lib/cn";
import { fechaCorta } from "@/lib/fechas";
import { UserFormDialog, type Sector } from "./user-form-dialog";

const EVENTO = {
  LOGIN: { texto: "Inicio de sesión", icono: LogIn, clase: "bg-accent-leaf-soft text-accent-leaf-strong" },
  LOGOUT: { texto: "Cierre de sesión", icono: LogOut, clase: "bg-bg-canvas text-text-secondary" },
  LOGIN_FALLIDO: { texto: "Intento fallido", icono: ShieldAlert, clase: "bg-status-danger-soft text-status-danger" },
};

type HeaderActionsProps = {
  accesos: EventoAcceso[];
  sectores: Sector[];
  roles: Rol[];
};

export function UsersHeaderActions({ accesos, sectores, roles }: HeaderActionsProps) {
  const [registro, setRegistro] = useState(false);
  const [nuevo, setNuevo] = useState(false);

  return (
    <>
      <Button variant="secondary" icon={History} onClick={() => setRegistro(true)}>
        Registro de accesos
      </Button>
      <Button icon={Plus} onClick={() => setNuevo(true)}>
        Nuevo usuario
      </Button>

      <Dialog
        open={registro}
        onClose={() => setRegistro(false)}
        title="Registro de accesos"
        description="Últimos inicios de sesión, cierres e intentos fallidos"
        className="max-w-[560px]"
      >
        {accesos.length === 0 ? (
          <p className="text-small-regular text-text-muted">Aún no hay accesos registrados.</p>
        ) : (
          <ol className="flex flex-col">
            {accesos.map((a) => {
              const e = EVENTO[a.accion];
              return (
                <li key={a.id} className="flex items-center gap-3 border-b border-border-default py-2.5 last:border-b-0">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", e.clase)}>
                    <e.icono size={15} aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-small-medium text-text-primary">{a.usuario}</span>
                    <span className="truncate text-caption text-text-muted">
                      {e.texto}
                      {a.ip ? ` · IP ${a.ip}` : ""}
                    </span>
                  </div>
                  <span className="shrink-0 text-right text-caption text-text-muted">
                    {fechaCorta(a.fecha)}
                    <br />
                    {a.hora}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </Dialog>

      <UserFormDialog open={nuevo} onClose={() => setNuevo(false)} sectores={sectores} roles={roles} />
    </>
  );
}
