"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { KeyRound, MoreHorizontal, Pencil, Search, UserCheck, UserX } from "lucide-react";
import { cambiarEstadoUsuario, restablecerContrasena } from "@/app/(app)/usuarios/actions";
import { toast } from "@/components/ui/toast";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import type { Rol } from "@/generated/prisma/enums";
import type { FilaUsuario } from "@/lib/data/usuarios";
import { cn } from "@/lib/cn";
import { ROL_INFO } from "@/lib/roles";
import { MIN_PASSWORD, PESTANAS_USUARIOS, type FiltrosUsuarios, type PestanaUsuarios } from "@/lib/usuarios";
import { CopyPasswordButton, PasswordTools } from "./password-tools";
import { UserFormDialog, type Sector } from "./user-form-dialog";

const columnas = [
  { titulo: "Usuario", clase: "min-w-0 flex-1" },
  { titulo: "Rol", clase: "w-[140px]" },
  { titulo: "Acceso", clase: "w-[100px]" },
  { titulo: "Estado", clase: "w-[90px]" },
  { titulo: "", clase: "w-5" },
];

type UsersListProps = {
  filas: FilaUsuario[];
  contadores: Record<PestanaUsuarios, number>;
  filtros: FiltrosUsuarios;
  sectores: Sector[];
  roles: Rol[];
};

type Accion = { tipo: "editar" | "estado" | "password"; fila: FilaUsuario } | null;

export function UsersList({ filas, contadores, filtros, sectores, roles }: UsersListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendiente, startTransition] = useTransition();
  const [q, setQ] = useState(filtros.q);
  const primera = useRef(true);
  const [menu, setMenu] = useState<{ fila: FilaUsuario; x: number; y: number } | null>(null);
  const [accion, setAccion] = useState<Accion>(null);

  const ir = (cambios: Partial<FiltrosUsuarios>) => {
    const f = { ...filtros, ...cambios };
    const params = new URLSearchParams();
    if (f.pestana !== "todos") params.set("estado", f.pestana);
    if (f.q) params.set("q", f.q);
    const query = params.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  };

  // Búsqueda con espera corta para no consultar en cada tecla.
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    const t = setTimeout(() => ir({ q: q.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const abrirMenu = (fila: FilaUsuario, boton: HTMLButtonElement) => {
    const r = boton.getBoundingClientRect();
    setMenu(menu?.fila.id === fila.id ? null : { fila, x: r.right, y: r.bottom + 6 });
  };

  return (
    <section
      className={cn(
        "flex w-full min-w-0 flex-col items-start gap-3 rounded-lg border border-border-default bg-bg-surface p-6 transition-opacity xl:flex-1",
        pendiente && "opacity-70",
      )}
      aria-busy={pendiente}
    >
      <div className="flex w-full flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Estado de los usuarios" className="flex max-w-full items-start gap-5 overflow-x-auto">
          {PESTANAS_USUARIOS.map((p) => {
            const activa = p.value === filtros.pestana;
            return (
              <button
                key={p.value}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => ir({ pestana: p.value })}
                className="flex shrink-0 cursor-pointer flex-col items-start gap-2 rounded-[4px] outline-none focus-visible:shadow-focus"
              >
                <span className="flex items-center gap-1.5">
                  <span className={cn("whitespace-nowrap text-small-medium", activa ? "text-text-primary" : "text-text-muted")}>{p.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-px text-caption",
                      activa ? "bg-brand-primary-soft text-brand-primary" : "bg-bg-canvas text-text-muted",
                    )}
                  >
                    {contadores[p.value]}
                  </span>
                </span>
                <span className={cn("h-0.5 w-full", activa ? "bg-brand-primary" : "bg-transparent")} aria-hidden />
              </button>
            );
          })}
        </div>
        <div className="hidden h-px min-w-px flex-1 sm:block" />
        <label className="flex h-9 w-full items-center gap-2 rounded-md border border-border-default px-3 py-2 focus-within:border-brand-primary focus-within:shadow-focus sm:w-[200px]">
          <Search size={16} className="shrink-0 text-text-muted" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar usuario…"
            aria-label="Buscar usuario"
            className="min-w-0 flex-1 bg-transparent text-small-regular text-text-primary outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:appearance-none"
          />
        </label>
      </div>

      <div className="relative w-full overflow-x-auto" onScroll={() => setMenu(null)}>
        <div role="table" className="flex min-w-[600px] flex-col gap-3">
          <div role="row" className="flex w-full items-start gap-4 rounded-[8px] bg-bg-subtle px-4 py-2.5">
            {columnas.map((c, i) => (
              <div key={i} role="columnheader" className={cn("flex shrink-0 text-overline uppercase whitespace-nowrap text-text-muted", c.clase)}>
                {c.titulo || <span className="sr-only">Acciones</span>}
              </div>
            ))}
          </div>

          {filas.length === 0 && (
            <div role="row" className="flex px-4 py-6">
              <p role="cell" className="text-small-regular text-text-muted">
                {filtros.q ? "No hay usuarios que coincidan con la búsqueda." : "No hay usuarios en esta vista."}
              </p>
            </div>
          )}

          {filas.map((u) => {
            const rol = ROL_INFO[u.rol];
            const gestionable = roles.includes(u.rol);
            return (
              <div
                key={u.id}
                role="row"
                className={cn(
                  "flex w-full items-center gap-4 border-b border-border-default px-4 py-[11px] last:border-b-0",
                  !u.activo && "opacity-60",
                )}
              >
                <div role="cell" className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Avatar name={u.nombre} size="md" src={u.foto} />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-small-medium text-text-primary">{u.nombre}</span>
                    <span className="truncate text-caption text-text-muted">{u.email}</span>
                  </div>
                </div>
                <div role="cell" className="flex w-[140px] shrink-0 items-center">
                  <Badge tone={rol.tono}>{rol.corto}</Badge>
                </div>
                <div role="cell" className="flex w-[100px] shrink-0 items-center">
                  <span className="whitespace-nowrap text-small-regular text-text-secondary">{u.acceso}</span>
                </div>
                <div role="cell" className="flex w-[90px] shrink-0 items-center">
                  <Badge tone={u.activo ? "success" : "neutral"}>{u.activo ? "Activo" : "Inactivo"}</Badge>
                </div>
                <div role="cell" className="flex w-5 shrink-0 items-center">
                  <button
                    type="button"
                    disabled={!gestionable}
                    aria-label={`Acciones para ${u.nombre}`}
                    aria-haspopup="menu"
                    aria-expanded={menu?.fila.id === u.id}
                    onClick={(e) => abrirMenu(u, e.currentTarget)}
                    className="flex cursor-pointer rounded-[4px] text-text-muted outline-none focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <MoreHorizontal size={18} aria-hidden />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {menu && (
        <MenuFila
          fila={menu.fila}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          onAccion={(tipo) => {
            setAccion({ tipo, fila: menu.fila });
            setMenu(null);
          }}
        />
      )}

      <UserFormDialog
        open={accion?.tipo === "editar"}
        onClose={() => setAccion(null)}
        sectores={sectores}
        roles={roles}
        usuario={accion?.tipo === "editar" ? accion.fila : undefined}
      />
      {accion?.tipo === "estado" && <EstadoDialog fila={accion.fila} onClose={() => setAccion(null)} />}
      {accion?.tipo === "password" && <PasswordDialog fila={accion.fila} onClose={() => setAccion(null)} />}
    </section>
  );
}

function MenuFila({
  fila,
  x,
  y,
  onClose,
  onAccion,
}: {
  fila: FilaUsuario;
  x: number;
  y: number;
  onClose: () => void;
  onAccion: (tipo: "editar" | "estado" | "password") => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const fuera = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const cerrar = () => onClose();
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    window.addEventListener("resize", cerrar);
    window.addEventListener("scroll", cerrar, true);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("resize", cerrar);
      window.removeEventListener("scroll", cerrar, true);
    };
  }, [onClose]);

  const opciones = [
    { tipo: "editar" as const, texto: "Editar datos", icono: Pencil, peligro: false, oculto: false },
    { tipo: "password" as const, texto: "Restablecer contraseña", icono: KeyRound, peligro: false, oculto: !fila.activo },
    {
      tipo: "estado" as const,
      texto: fila.activo ? "Desactivar usuario" : "Activar usuario",
      icono: fila.activo ? UserX : UserCheck,
      peligro: fila.activo,
      oculto: fila.esActual,
    },
  ].filter((o) => !o.oculto);

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={`Acciones para ${fila.nombre}`}
      style={{ top: y, left: x }}
      className="fixed z-40 flex min-w-[200px] -translate-x-full flex-col rounded-md border border-border-default bg-bg-surface p-1 shadow-elevated"
    >
      {opciones.map((o) => (
        <button
          key={o.tipo}
          type="button"
          role="menuitem"
          onClick={() => onAccion(o.tipo)}
          className={cn(
            "flex cursor-pointer items-center gap-2 rounded-[8px] px-3 py-2 text-left text-small-medium outline-none hover:bg-bg-subtle focus-visible:bg-bg-subtle",
            o.peligro ? "text-status-danger" : "text-text-primary",
          )}
        >
          <o.icono size={16} aria-hidden />
          {o.texto}
        </button>
      ))}
    </div>
  );
}

function EstadoDialog({ fila, onClose }: { fila: FilaUsuario; onClose: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  const activar = !fila.activo;

  const confirmar = () =>
    startTransition(async () => {
      const r = await cambiarEstadoUsuario(fila.id, activar);
      if (!r.ok) return setError(r.error ?? "No se pudo actualizar el usuario.");
      toast.success(activar ? "Usuario activado" : "Usuario desactivado", fila.nombre);
      onClose();
      router.refresh();
    });

  return (
    <Dialog
      open
      onClose={onClose}
      title={activar ? "Activar usuario" : "Desactivar usuario"}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" variant={activar ? "primary" : "danger"} onClick={confirmar} disabled={guardando}>
            {guardando ? "Guardando…" : activar ? "Activar" : "Desactivar"}
          </Button>
        </>
      }
    >
      <p className="text-body-regular text-text-secondary">
        {activar
          ? `${fila.nombre} podrá volver a ingresar al sistema con su usuario y contraseña.`
          : `${fila.nombre} no podrá ingresar al sistema y su sesión actual se cerrará. Sus registros se conservan.`}
      </p>
      {error && (
        <p role="alert" className="text-caption text-status-danger">
          {error}
        </p>
      )}
    </Dialog>
  );
}

function PasswordDialog({ fila, onClose }: { fila: FilaUsuario; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [guardando, startTransition] = useTransition();

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const r = await restablecerContrasena(fila.id, password);
      if (!r.ok) return setError(r.error ?? "No se pudo cambiar la contraseña.");
      setListo(true);
    });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Restablecer contraseña"
      description={`${fila.nombre} · ${fila.usuario}`}
      footer={
        listo ? (
          <Button type="button" onClick={onClose}>
            Listo
          </Button>
        ) : (
          <>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" form="form-password" disabled={guardando}>
              {guardando ? "Guardando…" : "Guardar contraseña"}
            </Button>
          </>
        )
      }
    >
      {listo ? (
        <div className="flex flex-col gap-3">
          <p role="status" className="text-body-regular text-text-secondary">
            La contraseña se actualizó. Compártela de forma segura con {fila.nombres}: al ingresar, el sistema le pedirá
            crear una propia.
          </p>
          <div className="flex items-center gap-3 rounded-md border border-border-default bg-bg-subtle px-3 py-2.5">
            <code className="min-w-0 flex-1 truncate font-mono text-body-medium text-text-primary select-all">{password}</code>
            <CopyPasswordButton valor={password} />
          </div>
        </div>
      ) : (
        <form id="form-password" onSubmit={guardar} className="flex flex-col gap-4">
          <Field
            label="Nueva contraseña temporal *"
            inputType="text"
            value={password}
            minLength={MIN_PASSWORD}
            maxLength={72}
            required
            autoFocus
            autoComplete="new-password"
            helper={`Mínimo ${MIN_PASSWORD} caracteres. Deberá cambiarla en su próximo ingreso.`}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordTools valor={password} onGenerar={setPassword} />
          {error && (
            <p role="alert" className="text-caption text-status-danger">
              {error}
            </p>
          )}
        </form>
      )}
    </Dialog>
  );
}
