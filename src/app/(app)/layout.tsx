import { Suspense, type ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileTabBar } from "@/components/movil/mobile-tab-bar";
import { requerirUsuario } from "@/lib/auth";
import { datosDeNavegacion, rutasPermitidas } from "@/lib/data/navegacion";
import { puedeEditar } from "@/lib/permisos";

// Área privada: cada pantalla depende de la sesión y de datos en vivo, así que puede esperar al servidor.
export const instant = false;

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full">
      <Suspense fallback={<Sidebar />}>
        <SidebarDelUsuario />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        {children}
        <Suspense>
          <BarraMovilDelUsuario />
        </Suspense>
      </div>
    </div>
  );
}

async function SidebarDelUsuario() {
  const usuario = await requerirUsuario();
  const { counts, lastSyncLabel } = await datosDeNavegacion(usuario);
  return <Sidebar allowedHrefs={rutasPermitidas(usuario)} counts={counts} lastSyncLabel={lastSyncLabel} />;
}

async function BarraMovilDelUsuario() {
  const usuario = await requerirUsuario();
  return <MobileTabBar allowedHrefs={rutasPermitidas(usuario)} puedeRegistrar={puedeEditar(usuario.rol, "atenciones")} />;
}
