import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type CalloutProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  tone?: "leaf" | "neutral";
};

export function Callout({ icon: Icon, title, description, tone = "neutral" }: CalloutProps) {
  const isLeaf = tone === "leaf";
  return (
    <div
      className={cn(
        "flex w-full items-start gap-3 rounded-lg p-4",
        isLeaf ? "bg-accent-leaf-soft text-accent-leaf-strong" : "border border-border-default bg-bg-surface",
      )}
    >
      <Icon size={20} className={cn("shrink-0", !isLeaf && "text-text-muted")} aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className={cn("text-small-medium", !isLeaf && "text-text-primary")}>{title}</p>
        <p className={cn("text-caption", !isLeaf && "text-text-muted")}>{description}</p>
      </div>
    </div>
  );
}
