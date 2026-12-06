"use client";

import { ArrowLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
};

type PageItem = number | "gap-start" | "gap-end";

/** Siempre muestra cinco casillas como máximo: 1 2 3 … 6, 1 … 4 … 6, 1 … 4 5 6. */
function pageItems(page: number, total: number): PageItem[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, "gap-end", total];
  if (page >= total - 2) return [1, "gap-start", total - 2, total - 1, total];
  return [1, "gap-start", page, "gap-end", total];
}

const boxClasses =
  "flex size-[34px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] text-small-medium";
const idleClasses = "border border-border-default bg-bg-surface text-text-secondary";

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages < 1) return null;

  return (
    <nav aria-label="Paginación" className={cn("flex items-center gap-2", className)}>
      <button
        type="button"
        aria-label="Página anterior"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={cn(boxClasses, idleClasses, "cursor-pointer outline-none focus-visible:shadow-focus disabled:cursor-default")}
      >
        <ArrowLeft size={16} aria-hidden />
      </button>

      {pageItems(page, totalPages).map((item) =>
        typeof item === "number" ? (
          <button
            key={item}
            type="button"
            aria-current={item === page ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={cn(
              boxClasses,
              "cursor-pointer outline-none focus-visible:shadow-focus",
              item === page ? "bg-brand-primary text-text-on-brand" : idleClasses,
            )}
          >
            {item}
          </button>
        ) : (
          <span key={item} className={cn(boxClasses, idleClasses)} aria-hidden>
            …
          </span>
        ),
      )}

      <button
        type="button"
        aria-label="Página siguiente"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className={cn(boxClasses, idleClasses, "cursor-pointer outline-none focus-visible:shadow-focus disabled:cursor-default")}
      >
        <ChevronRight size={16} aria-hidden />
      </button>
    </nav>
  );
}
