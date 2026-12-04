import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  optional,
  children,
  className,
  hintId,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | string[];
  required?: boolean;
  optional?: boolean;
  children: ReactNode;
  className?: string;
  hintId?: string;
}) {
  const errors = Array.isArray(error) ? error : error ? [error] : [];
  const describedBy = cn(
    hint && (hintId ?? `${htmlFor}-hint`),
    errors.length > 0 && `${htmlFor}-error`,
  ).trim();

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-fg text-sm font-medium">
          {label}
          {required ? (
            <span className="text-danger ml-1" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only"> (required)</span> : null}
        </label>
        {optional ? <span className="text-fg-subtle text-xs">Optional</span> : null}
      </div>

      {children}

      {hint ? (
        <p id={hintId ?? `${htmlFor}-hint`} className="text-fg-subtle text-xs leading-relaxed">
          {hint}
        </p>
      ) : null}

      {errors.length > 0 ? (
        <p
          id={`${htmlFor}-error`}
          className="text-danger flex items-start gap-1.5 text-xs"
          role="alert"
        >
          <span aria-hidden="true" className="mt-0.5">
            ⚠
          </span>
          <span>{errors.join(" ")}</span>
        </p>
      ) : null}
      {describedBy ? <span className="hidden" data-describedby={describedBy} /> : null}
    </div>
  );
}

export function Fieldset({
  legend,
  description,
  children,
  className,
}: {
  legend: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset className={cn("flex flex-col gap-3", className)}>
      <legend className="text-fg text-sm font-semibold">{legend}</legend>
      {description ? <p className="text-fg-subtle text-xs">{description}</p> : null}
      {children}
    </fieldset>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "border-border bg-canvas-elevated text-fg shadow-subtle placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-border-accent focus-visible:outline-ring aria-[invalid=true]:border-danger h-10 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      rows={rows}
      className={cn(
        "border-border bg-canvas-elevated text-fg shadow-subtle placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-border-accent focus-visible:outline-ring aria-[invalid=true]:border-danger w-full resize-y rounded-lg border px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "border-border bg-canvas-elevated text-fg shadow-subtle hover:border-border-strong focus-visible:border-border-accent focus-visible:outline-ring h-10 w-full appearance-none rounded-lg border px-3 pr-9 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60",
        "bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2374829a%22 stroke-width=%222%22><path d=%22M6 9l6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Checkbox({
  className,
  label,
  description,
  id,
  ...props
}: ComponentProps<"input"> & { label: string; description?: string }) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input
        id={id}
        type="checkbox"
        className="border-border-strong bg-canvas-elevated focus-visible:outline-ring mt-0.5 size-4 shrink-0 rounded accent-[var(--accent-strong)] focus-visible:outline-2 focus-visible:outline-offset-2"
        {...props}
      />
      <div className="space-y-0.5">
        <label htmlFor={id} className="text-fg text-sm font-medium">
          {label}
        </label>
        {description ? <p className="text-fg-subtle text-xs">{description}</p> : null}
      </div>
    </div>
  );
}
