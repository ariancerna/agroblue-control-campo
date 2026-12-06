import type { ButtonHTMLAttributes, ComponentProps } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "success";
export type ButtonSize = "lg" | "md" | "sm";

type ButtonStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-brand-primary text-text-on-brand hover:bg-brand-primary-hover",
  secondary: "border border-border-strong bg-bg-surface text-text-primary",
  ghost: "text-brand-primary",
  danger: "bg-status-danger text-text-on-brand",
  success: "bg-accent-leaf text-text-on-brand",
};

const sizeClasses: Record<ButtonSize, string> = {
  lg: "px-4.5 py-3.25 text-body-semibold",
  md: "px-4.5 py-2.5 text-body-semibold",
  sm: "px-3 py-1.5 text-small-medium",
};

const iconSize: Record<ButtonSize, number> = { lg: 18, md: 18, sm: 16 };

function buttonClasses(variant: ButtonVariant, size: ButtonSize, className?: string) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md transition-colors",
    "outline-none focus-visible:shadow-focus disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleProps;

export function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...props}>
      {Icon && <Icon size={iconSize[size]} aria-hidden />}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyleProps;

/** Enlace de navegación con la apariencia de un botón. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  icon: Icon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {Icon && <Icon size={iconSize[size]} aria-hidden />}
      {children}
    </Link>
  );
}

type ButtonAnchorProps = ComponentProps<"a"> & ButtonStyleProps;

/** Enlace normal (descargas, archivos) con la apariencia de un botón. */
export function ButtonAnchor({
  variant = "primary",
  size = "md",
  icon: Icon,
  className,
  children,
  ...props
}: ButtonAnchorProps) {
  return (
    <a className={buttonClasses(variant, size, className)} {...props}>
      {Icon && <Icon size={iconSize[size]} aria-hidden />}
      {children}
    </a>
  );
}
