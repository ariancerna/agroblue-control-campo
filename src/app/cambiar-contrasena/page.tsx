import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cerrarSesion } from "@/app/login/actions";
import { AccessHeader, AccessLayout } from "@/components/login/access-layout";
import { FirstPasswordForm } from "@/components/login/first-password-form";
import { LoginLinkButton } from "@/components/login/login-controls";
import { obtenerUsuarioActual } from "@/lib/auth";

export const metadata: Metadata = { title: "Crea tu contraseña · AgroBlue" };

export default function CambiarContrasenaPage() {
  return (
    <AccessLayout>
      <AccessHeader
        title="Crea tu contraseña"
        description={
          <Suspense fallback={<Explicacion />}>
            <Saludo />
          </Suspense>
        }
      />
      <FirstPasswordForm />
      <form action={cerrarSesion} className="mt-6 text-center text-[14px] leading-5">
        <LoginLinkButton type="submit">Cerrar sesión</LoginLinkButton>
      </form>
    </AccessLayout>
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
    <>
      {nombre ? `Hola, ${nombre}. ` : ""}Por seguridad, reemplaza la contraseña temporal que te entregó el administrador
      antes de continuar.
    </>
  );
}
