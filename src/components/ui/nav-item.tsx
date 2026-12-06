import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type NavItemProps = {
  href: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  count?: number;
  className?: string;
};

export function NavItem({
  href,
  label,
  icon: Icon,
  active = false,
  count,
  className,
}: NavItemProps) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 w-full items-center gap-3 rounded-md px-3 py-2.5 outline-none focus-visible:shadow-focus",
        active
          ? "bg-sidebar-item-active text-body-semibold text-text-on-brand"
          : "text-body-medium text-sidebar-text",
        className,
      )}
    >
      <Icon
        size={20}
        className={cn("shrink-0", active && "text-accent-leaf")}
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && (
        <span className="shrink-0 rounded-full bg-accent-leaf px-1.75 py-px text-caption text-text-on-brand">
          {count}
        </span>
      )}
    </Link>
  );
}
