"use client";

import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type ChoiceChipProps = {
  label: string;
  icon: LucideIcon;
  selected: boolean;
  onSelect: () => void;
};

export function ChoiceChip({ label, icon: Icon, selected, onSelect }: ChoiceChipProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-3.5 text-small-medium outline-none focus-visible:shadow-focus",
        selected
          ? "border-[1.5px] border-brand-primary bg-brand-primary-soft py-[8.5px] text-brand-primary"
          : "border border-border-default bg-bg-surface py-[9px] text-text-secondary",
      )}
    >
      <Icon size={16} aria-hidden />
      {label}
      {selected && <Check size={14} aria-hidden />}
    </button>
  );
}
