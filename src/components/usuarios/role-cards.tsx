import type { Rol } from "@/generated/prisma/enums";
import { cn } from "@/lib/cn";
import { ROLES } from "@/lib/permisos";
import { ROL_INFO } from "@/lib/roles";

const iconoTono: Record<Rol, string> = {
  ADMINISTRADOR: "bg-brand-primary-soft text-brand-primary",
  JEFE_CAMPO: "bg-accent-leaf-soft text-accent-leaf",
  SUPERVISOR: "bg-status-info-soft text-status-info",
  ALMACEN: "bg-status-warning-soft text-status-warning",
  SOPORTE_TI: "bg-bg-canvas text-text-secondary",
};

export function RoleCards({ usuariosPorRol }: { usuariosPorRol: Record<Rol, number> }) {
  return (
    <div className="grid w-full grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {ROLES.map((rol) => {
        const info = ROL_INFO[rol];
        const Icono = info.icono;
        const total = usuariosPorRol[rol];
        return (
          <article key={rol} className="flex min-w-0 flex-col items-start gap-3 rounded-lg border border-border-default bg-bg-surface p-[18px]">
            <div className="flex w-full items-center gap-2">
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", iconoTono[rol])}>
                <Icono size={18} aria-hidden />
              </span>
              <span className="h-px min-w-px flex-1" aria-hidden />
              <span className="whitespace-nowrap text-caption text-text-muted">
                {total} {total === 1 ? "usuario" : "usuarios"}
              </span>
            </div>
            <div className="flex w-full flex-col gap-0.5">
              <h2 className="text-body-semibold text-text-primary">{info.nombre}</h2>
              <p className="text-caption text-text-muted">{info.descripcion}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
