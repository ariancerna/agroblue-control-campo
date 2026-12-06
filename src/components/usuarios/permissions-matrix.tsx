import { Check, Eye, Lock } from "lucide-react";
import { MATRIZ_PERMISOS, MODULOS, ROLES, type NivelAcceso } from "@/lib/permisos";
import { ROL_INFO } from "@/lib/roles";
import { ROL_COLUMNA } from "@/lib/usuarios";

const NOMBRE_NIVEL = { edita: "Registrar y editar", lectura: "Solo lectura" };

function Celda({ nivel }: { nivel: NivelAcceso }) {
  if (nivel === "edita") {
    return (
      <span className="flex size-[22px] items-center justify-center rounded-full bg-accent-leaf-soft text-accent-leaf-strong">
        <Check size={13} aria-hidden />
      </span>
    );
  }
  if (nivel === "lectura") {
    return (
      <span className="flex size-[22px] items-center justify-center rounded-full bg-status-info-soft text-status-info">
        <Eye size={13} aria-hidden />
      </span>
    );
  }
  return (
    <span className="text-small-regular text-text-muted" aria-hidden>
      —
    </span>
  );
}

export function PermissionsMatrix() {
  return (
    <section className="flex w-full shrink-0 flex-col items-start gap-3.5 rounded-lg border border-border-default bg-bg-surface px-5 py-6 xl:w-[390px]">
      <div className="flex w-full items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-h3 text-text-primary">Matriz de permisos</h2>
          <p className="text-caption text-text-muted">Acceso por módulo según el rol</p>
        </div>
        <Lock size={18} className="shrink-0 text-text-muted" aria-hidden />
      </div>

      <div role="table" aria-label="Matriz de permisos por rol" className="flex w-full flex-col gap-3.5">
        <div role="row" className="flex w-full items-start rounded-[8px] bg-bg-subtle p-2.5">
          <span role="columnheader" className="min-w-0 flex-1 text-overline uppercase text-text-muted">
            Módulo
          </span>
          {ROLES.map((rol) => (
            <span key={rol} role="columnheader" title={ROL_INFO[rol].nombre} className="flex w-11 shrink-0 justify-center text-overline uppercase text-text-muted">
              {ROL_COLUMNA[rol]}
            </span>
          ))}
        </div>
        {MODULOS.map((m) => (
          <div key={m.clave} role="row" className="flex w-full items-center border-b border-border-default px-2.5 py-[9px] last:border-b-0">
            <span role="rowheader" className="min-w-0 flex-1 text-small-medium text-text-primary">
              {m.nombre}
            </span>
            {ROLES.map((rol) => {
              const nivel = MATRIZ_PERMISOS[m.clave][rol];
              const texto = nivel ? NOMBRE_NIVEL[nivel] : "Sin acceso";
              return (
                <span key={rol} role="cell" title={texto} className="flex h-6 w-11 shrink-0 items-center justify-center">
                  <Celda nivel={nivel} />
                  <span className="sr-only">{texto}</span>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-1.5">
          <span className="flex size-[18px] items-center justify-center rounded-full bg-accent-leaf-soft text-accent-leaf-strong">
            <Check size={11} aria-hidden />
          </span>
          <span className="text-caption text-text-muted">Registrar y editar</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="flex size-[18px] items-center justify-center rounded-full bg-status-info-soft text-status-info">
            <Eye size={11} aria-hidden />
          </span>
          <span className="text-caption text-text-muted">Solo lectura</span>
        </span>
        <span className="text-caption text-text-muted">— Sin acceso</span>
      </div>
    </section>
  );
}
