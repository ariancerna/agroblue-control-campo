import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type Column<T> = {
  key: string;
  header: string;
  /** Ancho de la columna, por ejemplo "w-[110px]" o "flex-1". */
  className?: string;
  cell: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  /** Si se indica, cada fila es un enlace (por ejemplo, para abrir su detalle). */
  getRowHref?: (row: T) => string;
  rowClassName?: string;
  className?: string;
  /** Texto que se muestra cuando no hay filas. */
  emptyMessage?: string;
};

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  getRowHref,
  rowClassName,
  className,
  emptyMessage = "No hay registros para mostrar.",
}: DataTableProps<T>) {
  return (
    <div role="table" className={cn("flex w-full flex-col", className)}>
      <div
        role="row"
        className="flex w-full items-start gap-4 rounded-[8px] bg-bg-subtle px-4 py-2.5"
      >
        {columns.map((column) => (
          <div
            key={column.key}
            role="columnheader"
            className={cn(
              "flex min-w-0 shrink-0 text-overline uppercase whitespace-nowrap text-text-muted",
              column.className,
            )}
          >
            {column.header}
          </div>
        ))}
      </div>

      {rows.length === 0 && (
        <div role="row" className="flex w-full px-4 py-6">
          <p role="cell" className="text-small-regular text-text-muted">
            {emptyMessage}
          </p>
        </div>
      )}

      {rows.map((row) => {
        const rowClasses = cn(
          "flex w-full items-center gap-4 border-b border-border-default px-4 py-[13px] last:border-b-0",
          rowClassName,
        );
        const cells = columns.map((column) => (
          <div
            key={column.key}
            role="cell"
            className={cn("flex min-w-0 shrink-0 items-center", column.className)}
          >
            {column.cell(row)}
          </div>
        ));
        const href = getRowHref?.(row);

        return href ? (
          <Link
            key={getRowKey(row)}
            href={href}
            scroll={false}
            role="row"
            className={cn(
              rowClasses,
              "outline-none transition-colors hover:bg-bg-subtle focus-visible:bg-bg-subtle",
            )}
          >
            {cells}
          </Link>
        ) : (
          <div key={getRowKey(row)} role="row" className={rowClasses}>
            {cells}
          </div>
        );
      })}
    </div>
  );
}
