"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Field, Input } from "@/components/ui/field";

/**
 * Password input with a show/hide control.
 *
 * The toggle is a real button with `aria-pressed`, not a decorative icon, so it
 * is reachable by keyboard and announced by screen readers.
 */
export function PasswordField({
  label,
  name,
  autoComplete = "current-password",
  hint,
  required = true,
  minLength = 8,
  id,
  placeholder,
}: {
  label: string;
  name: string;
  autoComplete?: "current-password" | "new-password";
  hint?: ReactNode;
  required?: boolean;
  minLength?: number;
  id?: string;
  placeholder?: string;
}) {
  const generatedId = useId();
  const fieldId = id ?? `password-${generatedId}`;
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label} htmlFor={fieldId} hint={hint} required={required}>
      <div className="relative">
        <Input
          id={fieldId}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          placeholder={placeholder}
          className="pr-11"
          aria-describedby={hint ? `${fieldId}-hint` : undefined}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          aria-controls={fieldId}
          className="text-fg-subtle hover:text-fg focus-visible:outline-ring absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </Field>
  );
}
