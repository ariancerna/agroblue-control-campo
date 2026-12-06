import Image from "next/image";
import { cn } from "@/lib/cn";

type BrandLogoProps = {
  /** "color" sobre fondos claros; "blanco" sobre fondos oscuros (barra lateral, panel de marca). */
  variant?: "color" | "blanco";
  className?: string;
  priority?: boolean;
};

/** Logotipo de AgroBlue (sin fondo). El ancho se define con `className`; el alto se ajusta solo. */
export function BrandLogo({ variant = "color", className, priority = false }: BrandLogoProps) {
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
