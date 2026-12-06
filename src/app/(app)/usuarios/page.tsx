import type { Metadata } from "next";
import { Topbar } from "@/components/layout/topbar";
import { PageHeader } from "@/components/ui/page-header";
import { UsersHeaderActions } from "@/components/usuarios/header-actions";
import { PermissionsMatrix } from "@/components/usuarios/permissions-matrix";
import { RoleCards } from "@/components/usuarios/role-cards";
import { UsersList } from "@/components/usuarios/users-list";
import { requerirPermiso } from "@/lib/auth";
import { leerFiltrosUsuarios, obtenerUsuarios, registroDeAccesos } from "@/lib/data/usuarios";
import { ROLES } from "@/lib/permisos";

export const metadata: Metadata = { title: "Usuarios y permisos · AgroBlue" };

// Depende de la sesión y de datos en vivo: la navegación puede esperar al servidor.
export const instant = false;

export default async function UsuariosPage({ searchParams }: PageProps<"/usuarios">) {
  const [user, params] = await Promise.all([requerirPermiso("usuarios", "lectura"), searchParams]);
  const filtros = leerFiltrosUsuarios(params);
  const [datos, accesos] = await Promise.all([obtenerUsuarios(filtros, user.id), registroDeAccesos()]);
  const puedeEditar = user.nivel === "edita";
  // Soporte TI administra cuentas, pero no administradores.
  const roles = user.rol === "ADMINISTRADOR" ? ROLES : ROLES.filter((r) => r !== "ADMINISTRADOR");

  return (
    <>
      <Topbar section="Gestión" page="Usuarios y permisos" />

      <main className="flex flex-col gap-6 px-4 py-5 md:px-8 md:py-7">
        <PageHeader
          overline="Gestión de accesos"
          title="Usuarios y permisos"
          description="Controla quién accede al sistema y qué puede hacer según su área de trabajo."
          actions={puedeEditar && <UsersHeaderActions accesos={accesos} sectores={datos.sectores} roles={roles} />}
        />

        <RoleCards usuariosPorRol={datos.usuariosPorRol} />

        <div className="flex flex-col items-start gap-5 xl:flex-row">
          <UsersList
            filas={datos.filas}
            contadores={datos.contadores}
            filtros={filtros}
            sectores={datos.sectores}
            roles={puedeEditar ? roles : []}
          />
          <PermissionsMatrix />
        </div>
      </main>
    </>
  );
}
