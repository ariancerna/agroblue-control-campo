"use client";

import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type TextareaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> & {
  label: string;
  value: string;
  maxLength: number;
  helper?: string;
  error?: boolean;
};

export function TextareaField({ label, value, maxLength, id, helper, error = false, ...props }: TextareaFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helperId = helper ? `${fieldId}-helper` : undefined;

  return (
    <div className="flex w-full flex-col items-start gap-1.5">
      <label htmlFor={fieldId} className="text-small-medium text-text-primary">
        {label}
      </label>
      <div
        className={cn(
          "flex h-24 w-full flex-col overflow-hidden rounded-md border bg-bg-surface px-3.5 py-3",
          error
            ? "border-status-danger"
            : "border-border-default focus-within:border-[1.5px] focus-within:border-brand-primary focus-within:shadow-focus",
        )}
      >
        <textarea
          {...props}
          id={fieldId}
          aria-invalid={error || undefined}
          aria-describedby={helperId}
          value={value}
          maxLength={maxLength}
          className="min-h-0 w-full flex-1 resize-none bg-transparent text-body-regular text-text-primary outline-none placeholder:text-text-muted"
        />
        <span className="text-right text-caption text-text-muted" aria-live="polite">
          {value.length} / {maxLength}
        </span>
      </div>
      {helper && (
        <p id={helperId} className={cn("text-caption", error ? "text-status-danger" : "text-text-muted")}>
          {helper}
        </p>
      )}
    </div>
  );
}
