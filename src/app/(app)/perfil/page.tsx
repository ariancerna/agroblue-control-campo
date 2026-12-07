import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { Topbar } from "@/components/layout/topbar";
import { PasswordForm } from "@/components/perfil/password-form";
import { ProfilePhoto } from "@/components/perfil/profile-photo";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ThemeSelector } from "@/components/ui/theme-selector";
import { requerirUsuario } from "@/lib/auth";
import { db } from "@/lib/db";
import { fechaRelativa } from "@/lib/fechas";
import { ROL_INFO } from "@/lib/roles";

export const metadata: Metadata = { title: "Mi perfil · AgroBlue" };

// Depende de la sesión: la navegación puede esperar al servidor.
export const instant = false;

function Dato({ label, children, nota }: { label: string; children: React.ReactNode; nota?: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-t border-border-default py-3 first:border-t-0 sm:flex-row sm:items-start sm:gap-4">
      <dt className="text-small-regular text-text-muted sm:w-40 sm:shrink-0">{label}</dt>
      <dd className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-small-medium break-words text-text-primary">{children}</span>
        {nota && <span className="text-caption text-text-muted">{nota}</span>}
      </dd>
    </div>
  );
}

export default async function PerfilPage() {
  const usuario = await requerirUsuario();
  const registro = await db.usuario.findUnique({
    where: { id: usuario.id },
    select: { ultimoAcceso: true, sector: { select: { nombre: true } } },
  });
  const rol = ROL_INFO[usuario.rol];

  return (
    <>
      <Topbar section="Cuenta" page="Mi perfil" />

      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <PageHeader
          overline="Tu cuenta"
          title="Mi perfil"
          description="Revisa tus datos, cambia tu foto y tu contraseña, y elige cómo se ve el sistema en este equipo."
        />

        <div className="flex flex-col items-start gap-5 xl:flex-row">
          <Card className="w-full gap-5 xl:flex-1">
            <CardHeader title="Datos de la cuenta" description="Los asigna Soporte TI al crear tu usuario." />
            <ProfilePhoto nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} />
            <dl className="flex w-full flex-col">
              <Dato label="Nombre">{usuario.nombre}</Dato>
              <Dato label="Usuario" nota="Solo un administrador puede cambiar tu usuario.">
                <span className="inline-flex items-center gap-1.5">
                  {usuario.usuario}
                  <Lock size={13} className="text-text-muted" aria-label="Solo lectura" />
                </span>
              </Dato>
              <Dato label="Correo">{usuario.email}</Dato>
              <Dato label="Rol">
                <Badge tone={rol.tono}>{rol.nombre}</Badge>
              </Dato>
              {registro?.sector && <Dato label="Sector">{registro.sector.nombre}</Dato>}
              <Dato label="Último acceso">
                {registro?.ultimoAcceso ? fechaRelativa(registro.ultimoAcceso) : "Primer ingreso"}
              </Dato>
            </dl>
          </Card>

          <div className="flex w-full flex-col gap-5 xl:w-[420px]">
            <Card className="w-full gap-5">
              <CardHeader title="Contraseña" description="Te pediremos la actual para confirmar que eres tú." />
              <PasswordForm />
            </Card>

            <Card className="w-full gap-4">
              <CardHeader title="Apariencia" description="Se guarda solo en este equipo." />
              <ThemeSelector className="w-full" />
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
