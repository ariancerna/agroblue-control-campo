import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardProps = {
  className?: string;
  children: ReactNode;
};

export function Card({ className, children }: CardProps) {
  return (
    <section
      className={cn(
        "flex flex-col items-start overflow-hidden rounded-lg border border-border-default bg-bg-surface p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}

type CardHeaderProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function CardHeader({
  title,
  description,
  action,
  className,
}: CardHeaderProps) {
  return (
    <div className={cn("flex w-full items-center gap-3", className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-h3 text-text-primary">{title}</h2>
        {description && (
          <p className="text-caption text-text-muted">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
