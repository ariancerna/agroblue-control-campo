import type { ReactNode } from "react";
import { IBM_Plex_Sans } from "next/font/google";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/cn";
import { BrandPanel } from "./brand-panel";

// Tipografía propia de las pantallas de acceso; el resto de la app conserva la suya.
const plexSans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

/**
 * Estructura de las pantallas de acceso (inicio de sesión y primera contraseña):
 * foto del cultivo a la izquierda y el formulario a la derecha. Usan los tokens `login-*`,
 * que no cambian con el tema oscuro; la clase `pantalla-acceso` completa el tema claro
 * en globals.css (controles nativos y autocompletado).
 */
export function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <main className={cn(plexSans.className, "pantalla-acceso flex min-h-dvh w-full bg-login-surface text-login-text")}>
      <BrandPanel />
      <div className="flex min-w-0 flex-1 items-center justify-center px-6 py-12 sm:px-10">
        <div className="flex w-full max-w-[420px] flex-col">{children}</div>
      </div>
    </main>
  );
}

/** Logo, título y una línea de contexto sobre el formulario. */
export function AccessHeader({ title, description }: { title: string; description: ReactNode }) {
  return (
    <>
      <BrandLogo variant="color" className="w-[150px]" priority />
      <h1 className="mt-10 text-[26px] leading-[34px] font-semibold text-login-text">{title}</h1>
      <p className="mt-1.5 text-[15px] leading-[22px] text-login-text-secondary">{description}</p>
    </>
  );
}

/** Aviso de error bajo el formulario; `role="alert"` hace que se anuncie al aparecer. */
export function AccessAlert({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-[6px] border border-login-danger/30 bg-login-danger-soft px-3.5 py-3 text-[14px] leading-5 text-login-danger"
    >
      {children}
    </p>
  );
}
