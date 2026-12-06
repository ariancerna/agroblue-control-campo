import { TrendingUp, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type KpiTone = "brand" | "leaf" | "warning" | "info";

type KpiCardProps = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: KpiTone;
  delta?: string;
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
          {delta && (
            <span className="inline-flex items-center gap-1 rounded-[6px] bg-accent-leaf-soft px-1.5 py-0.5 text-caption text-accent-leaf-strong">
              <TrendingUp size={14} aria-hidden />
              {delta}
            </span>
          )}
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
