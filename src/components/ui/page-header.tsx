import type { ReactNode } from "react";

type PageHeaderProps = {
  overline: string;
  title: string;
  description?: string;
  actions?: ReactNode;
};

export function PageHeader({
  overline,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex w-full flex-col gap-3 md:flex-row md:items-end">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-overline uppercase text-text-muted">{overline}</p>
        <h1 className="text-h1 text-text-primary">{title}</h1>
        {description && (
          <p className="text-body-regular text-text-secondary">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
