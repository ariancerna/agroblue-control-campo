import { cn } from "@/lib/cn";

export type AvatarSize = "sm" | "md" | "lg" | "xl";

type AvatarProps = {
  /** Nombre completo: se usa para las iniciales y como texto accesible. */
  name: string;
  size?: AvatarSize;
  /** Foto de perfil; sin ella se muestran las iniciales. */
  src?: string | null;
  className?: string;
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: "size-7 text-caption",
  md: "size-9 text-small-medium",
  lg: "size-12 text-body-semibold",
  xl: "size-20 text-h2",
};

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export function Avatar({ name, size = "sm", src, className }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-brand-primary-soft text-brand-primary",
        sizeClasses[size],
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto privada: la sirve la app con la sesión del usuario
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
