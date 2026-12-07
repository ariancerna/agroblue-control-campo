"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, ClipboardList, House, LayoutGrid, LogOut, Package, Plus, UserRound, X, type LucideIcon } from "lucide-react";
import { cerrarSesion } from "@/app/login/actions";
import { alCerrarSesion } from "@/lib/offline/cerrar-sesion";
import { Avatar } from "@/components/ui/avatar";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { cn } from "@/lib/cn";
import { navigation } from "@/lib/navigation";

type Tab = { href: string; label: string; icon: LucideIcon; activa: (ruta: string) => boolean };

const TABS: Tab[] = [
  { href: "/panel", label: "Inicio", icon: House, activa: (r) => r === "/panel" },
  { href: "/historial", label: "Atenciones", icon: ClipboardList, activa: (r) => r.startsWith("/historial") || r === "/atenciones" },
  { href: "/insumos", label: "Insumos", icon: Package, activa: (r) => r.startsWith("/insumos") },
];

/** Rutas que ya están en la barra: el resto de módulos va en el panel "Más". */
const EN_BARRA = ["/panel", "/atenciones", "/historial", "/insumos"];

/** Rutas a pantalla completa (asistente de registro): sin barra inferior. */
const SIN_BARRA = ["/atenciones/nueva"];

const enRuta = (ruta: string, href: string) => ruta === href || ruta.startsWith(`${href}/`);

type MobileTabBarProps = {
  /** Rutas a las que el usuario tiene acceso. */
  allowedHrefs: string[];
  /** Si puede registrar atenciones (botón central). */
  puedeRegistrar: boolean;
  /** Contadores por ruta (stock bajo, tickets abiertos), como en la barra lateral. */
  counts?: Partial<Record<string, number>>;
  usuario: { nombre: string; rol: string; fotoUrl: string | null };
};

/** Barra de navegación inferior de la app en celulares (en escritorio se usa la barra lateral). */
export function MobileTabBar({ allowedHrefs, puedeRegistrar, counts = {}, usuario }: MobileTabBarProps) {
  const pathname = usePathname();
  const [masAbierto, setMasAbierto] = useState(false);

  if (SIN_BARRA.some((r) => pathname.startsWith(r))) return null;

  const modulos = navigation
    .flatMap((g) => g.links)
    .filter((l) => allowedHrefs.includes(l.href) && !EN_BARRA.includes(l.href));
  const pendientes = modulos.reduce((total, m) => total + (counts[m.href] ?? 0), 0);
  const masActiva = masAbierto || enRuta(pathname, "/perfil") || modulos.some((m) => enRuta(pathname, m.href));

  const tabs = TABS.filter((t) => allowedHrefs.includes(t.href));
  // El botón central queda al medio: "Más" siempre va al final.
  const corte = Math.ceil((tabs.length + 1) / 2);
  const izquierda = tabs.slice(0, corte);
  const derecha = tabs.slice(corte);

  const claseTab = (activa: boolean) =>
    cn(
      "relative flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-[8px] outline-none focus-visible:shadow-focus",
      activa ? "text-brand-primary" : "text-text-muted",
    );

  const item = (t: Tab) => {
    const activa = !masAbierto && t.activa(pathname);
    return (
      <Link key={t.href} href={t.href} aria-current={activa ? "page" : undefined} className={claseTab(activa)}>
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
        <button
          type="button"
          onClick={() => setMasAbierto(true)}
          aria-haspopup="dialog"
          aria-expanded={masAbierto}
          className={claseTab(masActiva)}
        >
          <LayoutGrid size={22} aria-hidden />
          <span className="truncate text-caption">Más</span>
          {pendientes > 0 && (
            <span className="absolute -top-1 left-1/2 ml-1.5 rounded-full bg-accent-leaf px-1.5 text-caption text-text-on-brand">
              {pendientes}
            </span>
          )}
        </button>
      </nav>

      <PanelMas
        abierto={masAbierto}
        onCerrar={() => setMasAbierto(false)}
        modulos={modulos}
        counts={counts}
        pathname={pathname}
        usuario={usuario}
      />
    </>
  );
}

/** Movimiento mínimo para considerar que el dedo arrastra (y no que toca). */
const UMBRAL_TOQUE = 8;
/** Lo que hay que arrastrar el panel hacia abajo para cerrarlo. */
const DISTANCIA_CIERRE = 90;

/** Panel inferior con los demás módulos del rol y las opciones de la cuenta. */
function PanelMas({
  abierto,
  onCerrar,
  modulos,
  counts,
  pathname,
  usuario,
}: {
  abierto: boolean;
  onCerrar: () => void;
  modulos: { href: string; label: string; icon: LucideIcon }[];
  counts: Partial<Record<string, number>>;
  pathname: string;
  usuario: MobileTabBarProps["usuario"];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (abierto && !dialog.open) dialog.showModal();
    if (!abierto && dialog.open) dialog.close();
  }, [abierto]);

  // Mientras está abierto, la página de fondo no se desplaza.
  useEffect(() => {
    if (!abierto) return;
    const html = document.documentElement;
    const antes = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = antes;
    };
  }, [abierto]);

  // Deslizar hacia abajo cierra el panel, como en las hojas inferiores del sistema.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !abierto) return;
    let inicioY: number | null = null;
    let arrastre = 0;

    const inicio = (e: TouchEvent) => {
      // Solo si el contenido está arriba del todo; si no, el gesto desplaza el contenido.
      inicioY = dialog.scrollTop <= 0 ? e.touches[0].clientY : null;
      arrastre = 0;
      dialog.style.transition = "none";
    };
    const mover = (e: TouchEvent) => {
      if (inicioY === null) return;
      arrastre = e.touches[0].clientY - inicioY;
      if (arrastre <= UMBRAL_TOQUE) {
        dialog.style.transform = "";
        return;
      }
      e.preventDefault();
      dialog.style.transform = `translateY(${arrastre - UMBRAL_TOQUE}px)`;
    };
    const fin = () => {
      if (inicioY === null) return;
      inicioY = null;
      dialog.style.transition = "transform 180ms ease-out";
      if (arrastre > DISTANCIA_CIERRE) {
        dialog.style.transform = "translateY(100%)";
        setTimeout(() => cerrar.current(), 160);
      } else {
        dialog.style.transform = "";
      }
    };

    dialog.addEventListener("touchstart", inicio, { passive: true });
    dialog.addEventListener("touchmove", mover, { passive: false });
    dialog.addEventListener("touchend", fin);
    dialog.addEventListener("touchcancel", fin);
    return () => {
      dialog.removeEventListener("touchstart", inicio);
      dialog.removeEventListener("touchmove", mover);
      dialog.removeEventListener("touchend", fin);
      dialog.removeEventListener("touchcancel", fin);
      dialog.style.transform = "";
      dialog.style.transition = "";
    };
  }, [abierto]);

  const fila = (activa: boolean) =>
    cn(
      "flex h-12 w-full items-center gap-3 rounded-md px-3 text-left text-body-medium outline-none focus-visible:shadow-focus",
      activa ? "bg-brand-primary-soft text-brand-primary" : "text-text-primary",
    );

  return (
    <dialog
      ref={ref}
      aria-label="Más opciones"
      onClose={onCerrar}
      onClick={(e) => {
        if (e.target === ref.current) onCerrar();
      }}
      className="m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[20px] border-t border-border-default bg-bg-surface p-0 text-text-primary shadow-elevated backdrop:bg-sidebar-bg/45 open:animate-sheet-in lg:hidden"
    >
      {abierto && (
        <div className="flex flex-col gap-4 px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
          <span className="mx-auto h-1 w-10 rounded-full bg-border-strong" aria-hidden />

          <div className="flex items-center gap-3">
            <Avatar name={usuario.nombre} size="md" src={usuario.fotoUrl} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-semibold text-text-primary">{usuario.nombre}</span>
              <span className="truncate text-caption text-text-muted">{usuario.rol}</span>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar"
              className="flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-border-default text-text-secondary outline-none focus-visible:shadow-focus"
            >
              <X size={16} aria-hidden />
            </button>
          </div>

          <nav aria-label="Módulos" className="flex flex-col gap-0.5">
            <p className="px-3 pb-1 text-overline uppercase text-text-muted">Módulos</p>
            {modulos.map((m) => {
              const activa = enRuta(pathname, m.href);
              const total = counts[m.href];
              return (
                <Link key={m.href} href={m.href} onClick={onCerrar} aria-current={activa ? "page" : undefined} className={fila(activa)}>
                  <m.icon size={20} className="shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{m.label}</span>
                  {total ? (
                    <span className="shrink-0 rounded-full bg-accent-leaf px-1.75 py-px text-caption text-text-on-brand">{total}</span>
                  ) : (
                    <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-col gap-0.5 border-t border-border-default pt-3">
            <p className="px-3 pb-1 text-overline uppercase text-text-muted">Cuenta</p>
            <Link href="/perfil" onClick={onCerrar} aria-current={enRuta(pathname, "/perfil") ? "page" : undefined} className={fila(enRuta(pathname, "/perfil"))}>
              <UserRound size={20} className="shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">Mi perfil</span>
              <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
            </Link>
            <div className="flex items-center gap-3 px-3 py-2">
              <span className="min-w-0 flex-1 text-body-medium text-text-primary">Tema</span>
              <ThemeSelector compacto />
            </div>
            <form action={cerrarSesion} onSubmit={alCerrarSesion}>
              <button type="submit" className={cn(fila(false), "cursor-pointer text-status-danger")}>
                <LogOut size={20} className="shrink-0" aria-hidden />
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      )}
    </dialog>
  );
}
