import type { ReactNode } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";

export type Trend = "up" | "down";

export function TrendChip({ children, trend = "up" }: { children: ReactNode; trend?: Trend }) {
  const Icon = trend === "down" ? TrendingDown : TrendingUp;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] px-1.5 py-0.5 text-caption",
        trend === "down" ? "bg-status-danger-soft text-status-danger" : "bg-accent-leaf-soft text-accent-leaf-strong",
      )}
    >
      <Icon size={14} aria-hidden />
      {children}
    </span>
  );
}
