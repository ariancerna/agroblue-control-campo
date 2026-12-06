"use client";

import { cn } from "@/lib/cn";

type SegmentedProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** "subtle": fondo gris y opción blanca · "brand": contenedor blanco y opción de marca. */
  variant?: "subtle" | "brand";
};

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  variant = "subtle",
}: SegmentedProps<T>) {
  const brand = variant === "brand";
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "flex shrink-0 items-start gap-0.5 rounded-md",
        brand ? "border border-border-default bg-bg-surface p-1" : "bg-bg-canvas p-[3px]",
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "cursor-pointer whitespace-nowrap rounded-[8px] outline-none focus-visible:shadow-focus",
              brand ? "px-4.5 py-[7px] text-small-medium" : "px-3 py-[5px] text-caption",
              brand
                ? selected
                  ? "bg-brand-primary text-text-on-brand"
                  : "text-text-secondary"
                : selected
                  ? "bg-bg-surface text-text-primary shadow-xs"
                  : "text-text-muted",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
