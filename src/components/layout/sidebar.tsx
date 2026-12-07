"use client";

import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cerrarSesion } from "@/app/login/actions";
import { alCerrarSesion } from "@/lib/offline/cerrar-sesion";
import { NavItem } from "@/components/ui/nav-item";
import { navigation } from "@/lib/navigation";

type SidebarProps = {
  /** Rutas a las que el rol del usuario tiene acceso; sin valor, solo se muestra el marco. */
  allowedHrefs?: string[];
  /** Contadores por ruta (por ejemplo, insumos con stock bajo o tickets abiertos). */
  counts?: Partial<Record<string, number>>;
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ allowedHrefs, counts = {} }: SidebarProps) {
  const pathname = usePathname();
  const grupos = navigation
    .map((group) => ({ ...group, links: group.links.filter((link) => allowedHrefs?.includes(link.href)) }))
    .filter((group) => group.links.length > 0);

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-5 overflow-y-auto bg-sidebar-bg px-4 pt-5 pb-4 lg:flex print:!hidden">
      <div className="flex flex-col items-start gap-1.5 pl-2">
        <BrandLogo variant="blanco" className="w-[148px]" priority />
        <span className="text-caption whitespace-nowrap text-sidebar-text">Control de campo</span>
      </div>

      <nav aria-label="Navegación principal" className="flex flex-col gap-5">
        {grupos.map((group) => (
          <div key={group.title} className="flex flex-col gap-0.5">
            <p className="pb-1.5 pl-3 text-overline uppercase text-sidebar-text opacity-60">{group.title}</p>
            {group.links.map((link) => (
              <NavItem
                key={link.href}
                href={link.href}
                label={link.label}
                icon={link.icon}
                active={isActive(pathname, link.href)}
                count={counts[link.href] || undefined}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* Unidad productiva (por ahora, una sola). */}
      <div className="mt-auto flex w-full shrink-0 flex-col gap-0.5 rounded-[12px] border border-sidebar-border bg-sidebar-item-active px-3 py-2.5 whitespace-nowrap">
        <span className="text-overline uppercase text-sidebar-text">Unidad productiva</span>
        <span className="text-small-medium text-text-on-brand">Fundo Villa Alegre</span>
      </div>

      <form action={cerrarSesion} onSubmit={alCerrarSesion}>
        <button
          type="submit"
          className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-body-medium text-sidebar-text outline-none focus-visible:shadow-focus"
        >
          <LogOut size={20} className="shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-left">Cerrar sesión</span>
        </button>
      </form>
    </aside>
  );
}
