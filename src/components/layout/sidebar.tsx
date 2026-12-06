"use client";

import { usePathname } from "next/navigation";
import { ChevronDown, Leaf, LogOut, RefreshCw } from "lucide-react";
import { cerrarSesion } from "@/app/login/actions";
import { NavItem } from "@/components/ui/nav-item";
import { navigation } from "@/lib/navigation";

type SidebarProps = {
  /** Rutas a las que el rol del usuario tiene acceso; sin valor, solo se muestra el marco. */
  allowedHrefs?: string[];
  /** Contadores por ruta (por ejemplo, insumos con stock bajo o tickets abiertos). */
  counts?: Partial<Record<string, number>>;
  lastSyncLabel?: string;
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ allowedHrefs, counts = {}, lastSyncLabel }: SidebarProps) {
  const pathname = usePathname();
  const grupos = navigation
    .map((group) => ({ ...group, links: group.links.filter((link) => allowedHrefs?.includes(link.href)) }))
    .filter((group) => group.links.length > 0);

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-5 overflow-y-auto bg-sidebar-bg px-4 pt-5 pb-4 lg:flex print:!hidden">
      <div className="flex items-center gap-2.5 pl-2">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-linear-135 from-brand-primary to-accent-leaf to-50% text-text-on-brand">
          <Leaf size={20} aria-hidden />
        </span>
        <div className="flex flex-col whitespace-nowrap">
          <span className="text-h3 text-text-on-brand">Agro Blue</span>
          <span className="text-caption text-sidebar-text">Control de campo</span>
        </div>
      </div>

      <div className="flex w-full items-center gap-2.5 rounded-[12px] border border-sidebar-border bg-sidebar-item-active px-3 py-2.5 text-left">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 whitespace-nowrap">
          <span className="text-overline uppercase text-sidebar-text">Unidad productiva</span>
          <span className="text-small-medium text-text-on-brand">Fundo Villa Alegre</span>
        </span>
        <ChevronDown size={16} className="shrink-0 text-sidebar-text" aria-hidden />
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

      <div className="mt-auto flex w-full items-center gap-2.5 rounded-[12px] border border-sidebar-border p-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-accent-leaf/16 text-accent-leaf">
          <RefreshCw size={16} aria-hidden />
        </span>
        <div className="flex flex-col whitespace-nowrap">
          <span className="text-small-medium text-text-on-brand">Sincronizado</span>
          <span className="text-caption text-sidebar-text">{lastSyncLabel ?? " "}</span>
        </div>
      </div>

      <form action={cerrarSesion}>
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
