import { cn } from "@/lib/cn";

export type AvatarSize = "sm" | "md" | "lg";

type AvatarProps = {
  /** Nombre completo: se usa para las iniciales y como texto accesible. */
  name: string;
  size?: AvatarSize;
  className?: string;
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: "size-7 text-caption",
  md: "size-9 text-small-medium",
  lg: "size-12 text-body-semibold",
};

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export function Avatar({ name, size = "sm", className }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-brand-primary-soft text-brand-primary",
        sizeClasses[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
