import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "success";
export type ButtonSize = "md" | "sm";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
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
  md: "px-4.5 py-2.5 text-body-semibold",
  sm: "px-3 py-1.5 text-small-medium",
};

const iconSize: Record<ButtonSize, number> = { md: 18, sm: 16 };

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
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md transition-colors",
        "outline-none focus-visible:shadow-focus disabled:cursor-not-allowed",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={iconSize[size]} aria-hidden />}
      {children}
    </button>
  );
}
