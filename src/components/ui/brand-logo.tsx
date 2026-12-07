import Image from "next/image";
import { cn } from "@/lib/cn";

type BrandLogoProps = {
  /**
   * "color" sobre fondos claros; "blanco" sobre fondos oscuros (barra lateral, panel de marca);
   * "tema" sobre superficies que cambian con el tema (color en claro, blanco en oscuro).
   */
  variant?: "color" | "blanco" | "tema";
  className?: string;
  priority?: boolean;
};

/** Logotipo de AgroBlue (sin fondo). El ancho se define con `className`; el alto se ajusta solo. */
export function BrandLogo({ variant = "color", className, priority = false }: BrandLogoProps) {
  if (variant === "tema") {
    return (
      <>
        <BrandLogo variant="color" priority={priority} className={cn("dark:hidden", className)} />
        <BrandLogo variant="blanco" priority={priority} className={cn("hidden dark:block", className)} />
      </>
    );
  }
  return (
    <Image
      src={variant === "blanco" ? "/brand/agroblue-logo-blanco.png" : "/brand/agroblue-logo.png"}
      alt="AgroBlue"
      width={1112}
      height={244}
      priority={priority}
      className={cn("h-auto select-none", className)}
    />
  );
}
