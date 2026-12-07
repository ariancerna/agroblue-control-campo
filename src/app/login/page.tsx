import type { Metadata } from "next";
import { BrandPanel } from "@/components/login/brand-panel";
import { LoginForm } from "@/components/login/login-form";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ThemeSelector } from "@/components/ui/theme-selector";

export const metadata: Metadata = { title: "Inicio de sesión · AgroBlue" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen w-full bg-bg-surface">
      <BrandPanel />
      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center px-6 py-12">
        {/* Aún sin cuenta, el tema se puede elegir aquí (se guarda en el equipo). */}
        <ThemeSelector compacto className="absolute top-5 right-5" />
        {/* En celulares el panel de marca no se muestra: el logo va sobre el formulario. */}
        <div className="mb-10 lg:hidden">
          <BrandLogo variant="tema" className="w-[180px]" priority />
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
