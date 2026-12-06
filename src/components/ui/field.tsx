"use client";

import {
  useId,
  type HTMLInputTypeAttribute,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { DatePicker } from "./date-picker";
import { Select } from "./select";

export type FieldType = "input" | "select" | "date" | "search";

type FieldBaseProps = {
  label?: string;
  helper?: string;
  error?: boolean;
  className?: string;
  /** Elemento al final del control (por ejemplo, el botón para mostrar la contraseña). */
  trailing?: ReactNode;
};

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "className"
> & {
  /** Tipo HTML del input cuando `type` es "input" (text, email, password…). */
  inputType?: HTMLInputTypeAttribute;
};

type NativeSelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "className"
>;

export type FieldProps =
  | (FieldBaseProps & NativeInputProps & { type?: "input" | "date" | "search" })
  | (FieldBaseProps & NativeSelectProps & { type: "select" });

const controlTextClasses =
  "min-w-0 flex-1 bg-transparent text-body-regular text-text-primary outline-none placeholder:text-text-muted";

export function Field(props: FieldProps) {
  const {
    label,
    helper,
    error = false,
    className,
    trailing,
    type = "input",
    id: idProp,
    ...nativeProps
  } = props;

  const generatedId = useId();
  const id = idProp ?? generatedId;
  const helperId = helper ? `${id}-helper` : undefined;

  const a11yProps = {
    id,
    "aria-invalid": error || undefined,
    "aria-describedby": helperId,
  };

  let control: ReactNode;

  if (type === "select") {
    // Lista propia del sistema: el navegador no dibuja su desplegable.
    control = (
      <Select
        {...(nativeProps as NativeSelectProps)}
        {...a11yProps}
        className="flex-1"
      />
    );
  } else {
    const { inputType = "text", ...inputProps } =
      nativeProps as NativeInputProps;

    if (type === "date") {
      // Calendario propio del sistema (y hora, si el campo la incluye).
      const { value, defaultValue, min, max, ...resto } = inputProps;
      control = (
        <DatePicker
          {...resto}
          {...a11yProps}
          value={value === undefined ? undefined : String(value)}
          defaultValue={defaultValue === undefined ? undefined : String(defaultValue)}
          min={min === undefined ? undefined : String(min)}
          max={max === undefined ? undefined : String(max)}
          withTime={inputType === "datetime-local"}
          className="flex-1"
        />
      );
    } else if (type === "search") {
      control = (
        <>
          <Search size={18} className="shrink-0 text-text-muted" aria-hidden />
          <input
            {...inputProps}
            {...a11yProps}
            type="search"
            className={cn(
              controlTextClasses,
              "[&::-webkit-search-cancel-button]:appearance-none",
            )}
          />
        </>
      );
    } else {
      control = (
        <input
          {...inputProps}
          {...a11yProps}
          type={inputType}
          className={controlTextClasses}
        />
      );
    }
  }

  return (
    <div className={cn("flex w-full flex-col items-start gap-1.5", className)}>
      {label && (
        <label htmlFor={id} className="text-small-medium text-text-primary">
          {label}
        </label>
      )}

      <div
        className={cn(
          "flex w-full items-center gap-2 overflow-hidden rounded-md border bg-bg-surface px-3.5 py-2.75",
          error
            ? "border-status-danger"
            : "border-border-default focus-within:border-[1.5px] focus-within:border-brand-primary focus-within:shadow-focus has-[[data-invalido]]:border-status-danger",
        )}
      >
        {control}
        {trailing}
      </div>

      {helper && (
        <p
          id={helperId}
          className={cn(
            "text-caption",
            error ? "text-status-danger" : "text-text-muted",
          )}
        >
          {helper}
        </p>
      )}
    </div>
  );
}
