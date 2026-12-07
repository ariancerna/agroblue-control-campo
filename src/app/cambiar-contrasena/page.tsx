import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldCheck } from "lucide-react";
import { cerrarSesion } from "@/app/login/actions";
import { FirstPasswordForm } from "@/components/login/first-password-form";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { obtenerUsuarioActual } from "@/lib/auth";

export const metadata: Metadata = { title: "Crea tu contraseña · AgroBlue" };

export default function CambiarContrasenaPage() {
  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center bg-bg-surface px-6 py-12">
      <ThemeSelector compacto className="absolute top-5 right-5" />
      <div className="flex w-full max-w-[400px] flex-col items-start gap-6">
        <BrandLogo variant="tema" className="mb-4 w-[160px]" priority />
        <div className="flex w-full flex-col gap-2">
          <p className="text-overline uppercase text-brand-primary">Primer ingreso</p>
          <h1 className="text-h1 text-text-primary">Crea tu contraseña</h1>
          <Suspense fallback={<Explicacion />}>
            <Saludo />
          </Suspense>
        </div>
        <FirstPasswordForm />
        <div className="flex w-full items-center gap-1.5">
          <ShieldCheck size={14} className="shrink-0 text-accent-leaf" aria-hidden />
          <p className="min-w-0 flex-1 text-caption text-text-muted">Solo tú conocerás tu nueva contraseña.</p>
          <form action={cerrarSesion}>
            <button
              type="submit"
              className="cursor-pointer rounded-sm text-small-medium whitespace-nowrap text-brand-primary outline-none focus-visible:shadow-focus"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

async function Saludo() {
  // Depende de la sesión de la petición: no se prerenderiza.
  await connection();
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect("/salir");
  if (!usuario.debeCambiarContrasena) redirect("/panel");
  return <Explicacion nombre={usuario.nombres.split(" ")[0]} />;
}

function Explicacion({ nombre }: { nombre?: string }) {
  return (
    <p className="text-body-regular text-text-secondary">
      {nombre ? `Hola, ${nombre}. ` : ""}Por seguridad, reemplaza la contraseña temporal que te entregó el administrador
      antes de continuar.
    </p>
  );
}
