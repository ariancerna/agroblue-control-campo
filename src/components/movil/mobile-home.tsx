import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, ClipboardList, MapPin, Package, RefreshCw } from "lucide-react";
import { NotificationsButton, type NotificacionResumen } from "@/components/layout/notifications-button";
import { UserMenu } from "@/components/layout/user-menu";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { UsuarioSesion } from "@/lib/auth";
import type { AtencionMovil } from "@/lib/data/movil";
import { ROL_INFO } from "@/lib/roles";
import { OfflineBanner } from "./offline-banner";

type MobileHomeProps = {
  usuario: UsuarioSesion;
  sector: string | null;
  resumen: { atenciones: number; insumos: number; pendientes: number };
  atenciones: AtencionMovil[];
  notificaciones: NotificacionResumen[];
  puedeRegistrarAtencion: boolean;
  puedeRegistrarInsumos: boolean;
  /** Avisos sobre el resumen (por ejemplo, falta de permisos). */
  children?: ReactNode;
};

/** Inicio de la app en celulares: saludo, resumen del día, accesos rápidos y atenciones de hoy. */
export function MobileHome({
  usuario,
  sector,
  resumen,
  atenciones,
  notificaciones,
  puedeRegistrarAtencion,
  puedeRegistrarInsumos,
  children,
}: MobileHomeProps) {
  const cargo = [ROL_INFO[usuario.rol].nombre, sector].filter(Boolean).join(" · ");
  const pendientesEnEquipo = atenciones.filter((a) => a.porSincronizar).length;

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
        <OfflineBanner pendientes={pendientesEnEquipo} />
      </header>

      <main className="-mt-11 flex flex-col gap-5 px-5 pb-5">
        {children}
        <section aria-label="Resumen de hoy" className="flex items-start rounded-[18px] bg-bg-surface px-2 py-4 shadow-card">
          {[
            { valor: resumen.atenciones, texto: "Atenciones", clase: "text-text-primary" },
            { valor: resumen.insumos, texto: "Insumos", clase: "text-text-primary" },
            { valor: resumen.pendientes, texto: resumen.pendientes === 1 ? "Pendiente" : "Pendientes", clase: "text-status-warning" },
          ].map((d, i) => (
            <div key={d.texto} className="contents">
              {i > 0 && <span className="h-9 w-px shrink-0 self-center bg-border-default" aria-hidden />}
              <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
                <span className={`text-h1 ${d.clase}`}>{d.valor}</span>
                <span className="text-caption text-text-muted">{d.texto}</span>
              </div>
            </div>
          ))}
        </section>

        {(puedeRegistrarAtencion || puedeRegistrarInsumos) && (
          <div className="flex items-start gap-3">
            {puedeRegistrarAtencion && (
              <Link
                href="/atenciones/nueva"
                className="flex min-w-0 flex-1 flex-col items-start gap-3.5 rounded-[18px] bg-brand-primary p-4 text-text-on-brand outline-none focus-visible:shadow-focus"
              >
                <span className="flex size-10 items-center justify-center rounded-[12px] bg-text-on-brand/16">
                  <ClipboardList size={20} aria-hidden />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-body-semibold">Nueva atención</span>
                  <span className="text-caption opacity-80">Registrar labor</span>
                </span>
              </Link>
            )}
            {puedeRegistrarInsumos && (
              <Link
                href="/insumos"
                className="flex min-w-0 flex-1 flex-col items-start gap-3.5 rounded-[18px] bg-accent-leaf-soft p-4 text-accent-leaf-strong outline-none focus-visible:shadow-focus"
              >
                <span className="flex size-10 items-center justify-center rounded-[12px] bg-bg-surface">
                  <Package size={20} aria-hidden />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-body-semibold">Registrar insumos</span>
                  <span className="text-caption opacity-80">Consumo en campo</span>
                </span>
              </Link>
            )}
          </div>
        )}

        <div className="flex items-center">
          <h2 className="text-h3 text-text-primary">Mis atenciones de hoy</h2>
          <span className="h-px min-w-px flex-1" aria-hidden />
          <Link href="/historial" className="rounded-[4px] text-small-medium text-brand-primary outline-none focus-visible:shadow-focus">
            Ver todas
          </Link>
        </div>

        {atenciones.length === 0 ? (
          <p className="rounded-[16px] border border-border-default bg-bg-surface p-[14px] text-small-regular text-text-muted">
            Aún no registras atenciones hoy.
          </p>
        ) : (
          <ul className="flex flex-col gap-5">
            {atenciones.map((a) => (
              <li key={a.codigo}>
                <Link
                  href={`/historial?atencion=${a.codigo}`}
                  className="flex items-center gap-3 rounded-[16px] border border-border-default bg-bg-surface p-[14px] outline-none focus-visible:shadow-focus"
                >
                  <span
                    className={`flex size-[42px] shrink-0 items-center justify-center rounded-[12px] ${
                      a.porSincronizar ? "bg-status-warning-soft text-status-warning" : "bg-brand-primary-soft text-brand-primary"
                    }`}
                  >
                    {a.porSincronizar ? <RefreshCw size={20} aria-hidden /> : <ClipboardList size={20} aria-hidden />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-[3px]">
                    <span className="truncate text-small-medium text-text-primary">{a.tipo}</span>
                    <span className="flex min-w-0 items-center gap-1 text-text-muted">
                      <MapPin size={12} className="shrink-0" aria-hidden />
                      <span className="truncate text-caption">{a.meta}</span>
                    </span>
                    {a.porSincronizar ? <Badge tone="warning">Por sincronizar</Badge> : <Badge tone={a.estado.tone}>{a.estado.label}</Badge>}
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
