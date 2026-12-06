import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "brand"
  | "neutral";

type BadgeProps = {
  tone?: BadgeTone;
  showDot?: boolean;
  className?: string;
  children: ReactNode;
};

const toneClasses: Record<BadgeTone, string> = {
  success: "bg-accent-leaf-soft text-accent-leaf-strong",
  warning: "bg-status-warning-soft text-status-warning",
  danger: "bg-status-danger-soft text-status-danger",
  info: "bg-status-info-soft text-status-info",
  brand: "bg-brand-primary-soft text-brand-primary",
  neutral: "bg-bg-canvas text-text-secondary",
};

export function Badge({
  tone = "success",
  showDot = true,
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.75 text-caption",
        toneClasses[tone],
        className,
      )}
    >
      {showDot && (
        <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      )}
      {children}
    </span>
  );
}
