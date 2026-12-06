import { Fragment } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export type Step = {
  title: string;
  description: string;
};

type StepperProps = {
  steps: Step[];
  /** Índice (desde 0) del paso en curso. */
  current: number;
};

/** Color del conector que sigue al paso `from`. */
function connectorClass(from: number, current: number) {
  if (from < current) return "bg-accent-leaf";
  if (from === current) return "bg-brand-primary-soft";
  return "bg-border-default";
}

export function Stepper({ steps, current }: StepperProps) {
  return (
    <ol className="flex w-full items-center gap-3 rounded-lg border border-border-default bg-bg-surface px-5 py-3.5">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <Fragment key={step.title}>
            {index > 0 && (
              <li
                aria-hidden
                className={cn(
                  "h-0.5 min-w-0 flex-1 rounded-[1px]",
                  connectorClass(index - 1, current),
                )}
              />
            )}
            <li
              aria-current={active ? "step" : undefined}
              className="flex shrink-0 items-center gap-3"
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full text-small-medium",
                  done && "bg-accent-leaf text-text-on-brand",
                  active && "bg-brand-primary text-text-on-brand",
                  !done && !active && "border border-border-default bg-bg-canvas text-text-muted",
                )}
              >
                {done ? <Check size={16} aria-hidden /> : index + 1}
              </span>
              <span className="flex flex-col whitespace-nowrap">
                <span
                  className={cn(
                    "text-small-medium",
                    active || done ? "text-text-primary" : "text-text-secondary",
                  )}
                >
                  {step.title}
                </span>
                <span className="text-caption text-text-muted">{step.description}</span>
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
