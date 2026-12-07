import { ChevronDown, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { requerirUsuario } from "@/lib/auth";
import { db } from "@/lib/db";
import { fechaRelativa } from "@/lib/fechas";
import { NotificationsButton } from "./notifications-button";
import { TopbarSearch } from "./topbar-search";
import { UserMenu } from "./user-menu";

type TopbarProps = {
  section: string;
  page: string;
};

export async function Topbar({ section, page }: TopbarProps) {
  const user = await requerirUsuario();
  const notificaciones = await db.notificacion.findMany({
    where: { usuarioId: user.id, leida: false },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return (
    <header className="flex h-[68px] shrink-0 items-center gap-4 border-b border-border-default bg-bg-surface px-4 md:px-8 print:!hidden">
      <nav aria-label="Ruta" className="flex min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-2 whitespace-nowrap text-small-medium">
          <li className="hidden text-text-muted sm:block">{section}</li>
          <li aria-hidden className="hidden sm:block">
            <ChevronRight size={14} className="text-text-muted" />
          </li>
          <li aria-current="page" className="truncate text-text-primary">
            {page}
          </li>
        </ol>
      </nav>

      <TopbarSearch />

      <NotificationsButton
        items={notificaciones.map((n) => ({
          id: n.id,
          titulo: n.titulo,
          mensaje: n.mensaje,
          enlace: n.enlace,
          hace: fechaRelativa(n.createdAt),
        }))}
      />

      <span className="hidden h-7 w-px shrink-0 bg-border-default md:block" aria-hidden />

      <UserMenu nombre={user.nombre} rol={user.rolNombre}>
        <Avatar name={user.nombre} size="md" src={user.fotoUrl} />
        <span className="hidden flex-col whitespace-nowrap md:flex">
          <span className="text-small-medium text-text-primary">{user.nombre}</span>
          <span className="text-caption text-text-muted">{user.rolNombre}</span>
        </span>
        <ChevronDown size={16} className="hidden text-text-muted md:block" aria-hidden />
      </UserMenu>
    </header>
  );
}
