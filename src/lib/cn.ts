type ClassValue = string | false | null | undefined;

/** Une clases de Tailwind ignorando los valores vacíos o condicionales falsos. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
