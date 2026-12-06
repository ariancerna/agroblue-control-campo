"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, House, LifeBuoy, Package, Plus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type Tab = { href: string; label: string; icon: LucideIcon; activa: (ruta: string) => boolean };

const TABS: Tab[] = [
  { href: "/panel", label: "Inicio", icon: House, activa: (r) => r === "/panel" },
  { href: "/historial", label: "Atenciones", icon: ClipboardList, activa: (r) => r.startsWith("/historial") || r === "/atenciones" },
  { href: "/insumos", label: "Insumos", icon: Package, activa: (r) => r.startsWith("/insumos") || r.startsWith("/stock") },
  { href: "/mesa-de-ayuda", label: "Soporte", icon: LifeBuoy, activa: (r) => r.startsWith("/mesa-de-ayuda") },
];

/** Rutas a pantalla completa (asistente de registro): sin barra inferior. */
const SIN_BARRA = ["/atenciones/nueva"];

type MobileTabBarProps = {
  /** Rutas a las que el usuario tiene acceso. */
  allowedHrefs: string[];
  /** Si puede registrar atenciones (botón central). */
  puedeRegistrar: boolean;
};

/** Barra de navegación inferior de la app en celulares (en escritorio se usa la barra lateral). */
export function MobileTabBar({ allowedHrefs, puedeRegistrar }: MobileTabBarProps) {
  const pathname = usePathname();
  if (SIN_BARRA.some((r) => pathname.startsWith(r))) return null;

  const tabs = TABS.filter((t) => allowedHrefs.includes(t.href));
  const izquierda = tabs.slice(0, Math.ceil(tabs.length / 2));
  const derecha = tabs.slice(Math.ceil(tabs.length / 2));

  const item = (t: Tab) => {
    const activa = t.activa(pathname);
    return (
      <Link
        key={t.href}
        href={t.href}
        aria-current={activa ? "page" : undefined}
        className={cn(
          "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[8px] outline-none focus-visible:shadow-focus",
          activa ? "text-brand-primary" : "text-text-muted",
        )}
      >
        <t.icon size={22} aria-hidden />
        <span className="truncate text-caption">{t.label}</span>
      </Link>
    );
  };

  return (
    <>
      {/* Reserva el alto de la barra para que no tape el contenido. */}
      <div className="h-[91px] shrink-0 lg:hidden print:hidden" aria-hidden />
      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center border-t border-border-default bg-bg-surface px-3 pt-2.5 pb-[max(24px,env(safe-area-inset-bottom))] lg:hidden print:hidden"
      >
        {izquierda.map(item)}
        {puedeRegistrar && (
          <div className="flex min-w-0 flex-1 flex-col items-center">
            <Link
              href="/atenciones/nueva"
              aria-label="Nueva atención"
              className="flex size-14 items-center justify-center rounded-[18px] bg-brand-primary text-text-on-brand shadow-fab outline-none focus-visible:shadow-focus"
            >
              <Plus size={26} aria-hidden />
            </Link>
          </div>
        )}
        {derecha.map(item)}
      </nav>
    </>
  );
}
