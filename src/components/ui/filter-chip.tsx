import { X } from "lucide-react";

type FilterChipProps = {
  label: string;
  onRemove: () => void;
};

/** Filtro aplicado que se puede quitar con la X. */
export function FilterChip({ label, onRemove }: FilterChipProps) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 overflow-hidden rounded-full bg-brand-primary-soft px-2.5 py-1 text-caption text-brand-primary">
      {label}
      <button
        type="button"
        aria-label={`Quitar filtro ${label}`}
        onClick={onRemove}
        className="cursor-pointer rounded-full outline-none focus-visible:shadow-focus"
      >
        <X size={12} aria-hidden />
      </button>
    </span>
  );
}
