import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { TrendChip, type Trend } from "./trend-chip";

export type KpiTone = "brand" | "leaf" | "warning" | "info";

type KpiCardProps = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: KpiTone;
  delta?: string;
  trend?: Trend;
  caption?: string;
  className?: string;
};

const toneClasses: Record<KpiTone, string> = {
  brand: "bg-brand-primary-soft text-brand-primary",
  leaf: "bg-accent-leaf-soft text-accent-leaf",
  warning: "bg-status-warning-soft text-status-warning",
  info: "bg-status-info-soft text-status-info",
};

export function KpiCard({
  label,
  value,
  icon: Icon,
  tone = "brand",
  delta,
  trend,
  caption,
  className,
}: KpiCardProps) {
  return (
    <article
      className={cn(
        "flex flex-col items-start gap-3.5 rounded-lg border border-border-default bg-bg-surface p-5",
        className,
      )}
    >
      <div className="flex w-full items-center gap-2">
        <h3 className="min-w-0 flex-1 text-small-medium text-text-secondary">
          {label}
        </h3>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-md",
            toneClasses[tone],
          )}
        >
          <Icon size={18} aria-hidden />
        </span>
      </div>

      <p className="whitespace-nowrap text-kpi text-text-primary">{value}</p>

      {(delta || caption) && (
        <div className="flex items-center gap-2">
          {delta && <TrendChip trend={trend}>{delta}</TrendChip>}
          {caption && (
            <span className="whitespace-nowrap text-caption text-text-muted">
              {caption}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
