import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";

/** Contorno de foco de las pantallas de acceso: visible solo al navegar con teclado. */
export const focoVisible =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-login-leaf";

type LoginFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  /** Texto de ayuda bajo el campo. */
  hint?: string;
  /** Mensaje de error bajo el campo (reemplaza a la ayuda). */
  error?: string;
  /** Marca el campo en rojo sin mensaje propio (el aviso va en otro lugar). */
  invalid?: boolean;
  /** Control dentro del campo, a la derecha (p. ej. mostrar contraseña). */
  trailing?: ReactNode;
};

/** Campo de texto con label visible, 48 px de alto. */
export function LoginField({ label, hint, error, invalid = false, trailing, id, ...input }: LoginFieldProps) {
  const generado = useId();
  const campoId = id ?? generado;
  const nota = error ?? hint;
  const notaId = nota ? `${campoId}-nota` : undefined;
  const conError = invalid || Boolean(error);

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={campoId} className="text-[14px] leading-5 font-medium text-login-text">
        {label}
      </label>
      <div
        className={cn(
          "flex h-12 w-full items-center rounded-[6px] border bg-login-surface transition-colors",
          "focus-within:border-login-leaf focus-within:shadow-login-focus",
          conError ? "border-login-danger" : "border-login-border",
        )}
      >
        <input
          id={campoId}
          aria-invalid={conError || undefined}
          aria-describedby={notaId}
          className="h-full min-w-0 flex-1 rounded-[6px] bg-transparent px-3.5 text-[16px] text-login-text outline-none"
          {...input}
        />
        {trailing && <div className="flex shrink-0 items-center pr-1">{trailing}</div>}
      </div>
      {nota && (
        <p id={notaId} className={cn("text-[13px] leading-[18px]", error ? "text-login-danger" : "text-login-text-muted")}>
          {nota}
        </p>
      )}
    </div>
  );
}

/** Botón dentro del campo para mostrar u ocultar la contraseña (botón de alternancia). */
export function PasswordToggle({ visible, onToggle, label = "Mostrar contraseña" }: {
  visible: boolean;
  onToggle: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={visible}
      className={cn(
        "flex size-10 cursor-pointer items-center justify-center rounded-[4px] text-login-text-muted hover:text-login-text",
        focoVisible,
      )}
    >
      {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
    </button>
  );
}

type LoginButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" };

/** Botón de 48 px: principal (azul arándano) o secundario (contorno). */
export function LoginButton({ variant = "primary", className, type = "button", ...props }: LoginButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[6px] px-5 text-[16px] font-medium whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed",
        focoVisible,
        variant === "primary"
          ? "bg-login-primary text-login-text-inverse hover:bg-login-primary-hover disabled:bg-login-primary-hover"
          : "border border-login-border bg-login-surface text-login-text hover:bg-login-subtle",
        className,
      )}
      {...props}
    />
  );
}

/** Acción con aspecto de enlace (abre ventanas o envía un formulario, no navega). */
export function LoginLinkButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer rounded-[2px] font-medium text-login-primary underline-offset-2 hover:underline",
        focoVisible,
        className,
      )}
      {...props}
    />
  );
}
