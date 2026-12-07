import type { ReactNode } from "react";
import Link from "next/link";
import {
  ChevronRight,
  ClipboardList,
  LifeBuoy,
  MapPin,
  Package,
  RefreshCw,
  Ticket,
  TriangleAlert,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { NotificationsButton, type NotificacionResumen } from "@/components/layout/notifications-button";
import { UserMenu } from "@/components/layout/user-menu";
import { Avatar } from "@/components/ui/avatar";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { UsuarioSesion } from "@/lib/auth";
import type { NivelStock } from "@/lib/data/stock";
import type { TonoSla } from "@/lib/data/tickets";
import type { DatoResumen, InicioMovil } from "@/lib/data/movil";
import { cn } from "@/lib/cn";
import { puedeEditar, puedeVer } from "@/lib/permisos";
import { ROL_INFO } from "@/lib/roles";
import { PRIORIDAD_INFO, ROLES_AGENTE } from "@/lib/tickets";
import { OfflineBanner } from "./offline-banner";

type MobileHomeProps = {
  usuario: UsuarioSesion;
  inicio: InicioMovil;
  notificaciones: NotificacionResumen[];
  /** Avisos sobre el resumen (por ejemplo, falta de permisos). */
  children?: ReactNode;
};

type Accion = { href: string; icon: LucideIcon; titulo: string; texto: string };

/** Los dos accesos más útiles para el rol, en orden de prioridad. */
function accionesDelRol(rol: UsuarioSesion["rol"]): Accion[] {
  const agente = (ROLES_AGENTE as readonly string[]).includes(rol);
  const candidatas: (Accion | false)[] = [
    puedeEditar(rol, "atenciones") && { href: "/atenciones/nueva", icon: ClipboardList, titulo: "Nueva atención", texto: "Registrar labor" },
    puedeEditar(rol, "insumos") && { href: "/insumos", icon: Package, titulo: "Registrar insumos", texto: "Consumo en campo" },
    puedeEditar(rol, "stock") && { href: "/stock", icon: Warehouse, titulo: "Stock", texto: "Inventario y solicitudes" },
    puedeVer(rol, "mesaAyuda") && {
      href: "/mesa-de-ayuda",
      icon: LifeBuoy,
      titulo: "Mesa de ayuda",
      texto: agente ? "Atender tickets" : "Reportar un problema",
    },
    puedeEditar(rol, "usuarios") && { href: "/usuarios", icon: Users, titulo: "Usuarios", texto: "Cuentas y accesos" },
  ];
  return candidatas.filter((a): a is Accion => Boolean(a)).slice(0, 2);
}

const TONO_DATO: Record<NonNullable<DatoResumen["tono"]>, string> = {
  warning: "text-status-warning",
  danger: "text-status-danger",
};

const NIVEL: Record<Exclude<NivelStock, "disponible">, { label: string; tone: BadgeTone; chip: string }> = {
  critico: { label: "Crítico", tone: "danger", chip: "bg-status-danger-soft text-status-danger" },
  bajo: { label: "Bajo", tone: "warning", chip: "bg-status-warning-soft text-status-warning" },
};

const TONO_SLA: Record<TonoSla, string> = {
  danger: "text-status-danger",
  warning: "text-status-warning",
  normal: "text-text-muted",
  success: "text-accent-leaf",
};

/** Inicio de la app en celulares: saludo, resumen del día según el rol, accesos rápidos y lo más reciente. */
export function MobileHome({ usuario, inicio, notificaciones, children }: MobileHomeProps) {
  const cargo = [ROL_INFO[usuario.rol].nombre, inicio.sector].filter(Boolean).join(" · ");
  const acciones = accionesDelRol(usuario.rol);
  const { lista } = inicio;

  return (
    <div className="flex min-h-full flex-col bg-bg-canvas lg:hidden">
      <header className="flex flex-col gap-[18px] bg-linear-[139deg] from-hero-from from-7% to-hero-to to-79% pt-[calc(env(safe-area-inset-top)+24px)] pb-[60px]">
        <div className="flex items-center gap-3 px-6">
          <UserMenu nombre={usuario.nombre} rol={usuario.rolNombre} align="left">
            <Avatar name={usuario.nombre} size="lg" src={usuario.fotoUrl} />
          </UserMenu>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h1 className="truncate text-h2 text-text-on-brand">Hola, {usuario.nombres.split(" ")[0]}</h1>
            <p className="truncate text-caption text-sidebar-text">{cargo}</p>
          </div>
          <NotificationsButton items={notificaciones} variant="hero" />
        </div>
        <OfflineBanner pendientes={inicio.porSincronizar} />
      </header>

      <main className="-mt-11 flex flex-col gap-5 px-5 pb-5">
        {children}
        <section aria-labelledby="resumen-inicio" className="flex flex-col gap-3 rounded-[18px] bg-bg-surface px-2 pt-3.5 pb-4 shadow-card">
          <h2 id="resumen-inicio" className="px-3 text-overline uppercase text-text-muted">
            {inicio.resumen.titulo}
          </h2>
          <div className="flex items-start">
            {inicio.resumen.datos.map((d, i) => {
              const contenido = (
                <>
                  <span className={cn("text-h1", d.tono ? TONO_DATO[d.tono] : "text-text-primary")}>{d.valor}</span>
                  <span className="text-caption text-text-muted">{d.texto}</span>
                </>
              );
              const clase = "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[10px] px-1 text-center";
              return (
                <div key={d.texto} className="contents">
                  {i > 0 && <span className="h-9 w-px shrink-0 self-center bg-border-default" aria-hidden />}
                  {d.href ? (
                    <Link href={d.href} className={cn(clase, "outline-none focus-visible:shadow-focus")}>
                      {contenido}
                    </Link>
                  ) : (
                    <div className={clase}>{contenido}</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {acciones.length > 0 && (
          <div className="flex items-start gap-3">
            {acciones.map((a, i) => (
              <Link
                key={a.href}
                href={a.href}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-start gap-3.5 rounded-[18px] p-4 outline-none focus-visible:shadow-focus",
                  i === 0 ? "bg-brand-primary text-text-on-brand" : "bg-accent-leaf-soft text-accent-leaf-strong",
                )}
              >
                <span className={cn("flex size-10 items-center justify-center rounded-[12px]", i === 0 ? "bg-text-on-brand/16" : "bg-bg-surface")}>
                  <a.icon size={20} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-body-semibold">{a.titulo}</span>
                  <span className="text-caption opacity-80">{a.texto}</span>
                </span>
              </Link>
            ))}
          </div>
        )}

        <div className="flex items-center">
          <h2 className="text-h3 text-text-primary">{lista.titulo}</h2>
          <span className="h-px min-w-px flex-1" aria-hidden />
          <Link href={lista.href} className="rounded-[4px] text-small-medium text-brand-primary outline-none focus-visible:shadow-focus">
            Ver todo
          </Link>
        </div>

        {lista.items.length === 0 ? (
          <p className="rounded-[16px] border border-border-default bg-bg-surface p-[14px] text-small-regular text-text-muted">{lista.vacio}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {lista.tipo === "atenciones" &&
              lista.items.map((a) => (
                <Fila
                  key={a.codigo}
                  href={`/historial?atencion=${a.codigo}`}
                  icon={a.porSincronizar ? RefreshCw : ClipboardList}
                  chip={a.porSincronizar ? "bg-status-warning-soft text-status-warning" : "bg-brand-primary-soft text-brand-primary"}
                  titulo={a.tipo}
                  meta={a.meta}
                  conLugar
                >
                  {a.porSincronizar ? <Badge tone="warning">Por sincronizar</Badge> : <Badge tone={a.estado.tone}>{a.estado.label}</Badge>}
                </Fila>
              ))}
            {lista.tipo === "stock" &&
              lista.items.map((i) => {
                const nivel = NIVEL[i.nivel === "critico" ? "critico" : "bajo"];
                return (
                  <Fila key={i.codigo} href="/stock" icon={TriangleAlert} chip={nivel.chip} titulo={i.nombre} meta={i.meta}>
                    <Badge tone={nivel.tone}>{nivel.label}</Badge>
                  </Fila>
                );
              })}
            {lista.tipo === "tickets" &&
              lista.items.map((t) => {
                const prioridad = PRIORIDAD_INFO[t.prioridad];
                return (
                  <Fila key={t.codigo} href={t.href} icon={Ticket} chip="bg-status-info-soft text-status-info" titulo={t.asunto} meta={t.meta}>
                    <span className="flex items-center gap-2">
                      <Badge tone={prioridad.tono}>{prioridad.nombre}</Badge>
                      <span className={cn("text-caption", TONO_SLA[t.sla.tono])}>{t.sla.texto}</span>
                    </span>
                  </Fila>
                );
              })}
          </ul>
        )}
      </main>
    </div>
  );
}

/** Fila de la lista del inicio: ícono, título, detalle, estado y flecha. */
function Fila({
  href,
  icon: Icon,
  chip,
  titulo,
  meta,
  conLugar = false,
  children,
}: {
  href: string;
  icon: LucideIcon;
  chip: string;
  titulo: string;
  meta: string;
  conLugar?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 rounded-[16px] border border-border-default bg-bg-surface p-[14px] outline-none focus-visible:shadow-focus"
      >
        <span className={cn("flex size-[42px] shrink-0 items-center justify-center rounded-[12px]", chip)}>
          <Icon size={20} aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start gap-[3px]">
          <span className="w-full truncate text-small-medium text-text-primary">{titulo}</span>
          <span className="flex w-full min-w-0 items-center gap-1 text-text-muted">
            {conLugar && <MapPin size={12} className="shrink-0" aria-hidden />}
            <span className="truncate text-caption">{meta}</span>
          </span>
          {children}
        </span>
        <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
      </Link>
    </li>
  );
}
