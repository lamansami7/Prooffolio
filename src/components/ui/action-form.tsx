"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { flattenFieldErrors, idleState, type ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";

type ServerAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Form wrapper for server actions.
 *
 * - Shows validation and server errors in a live region.
 * - Surfaces success as a toast, and resets the form when asked.
 * - Keeps the submit button pending state without extra client state.
 */
export function ActionForm({
  action,
  children,
  className,
  submitLabel = "Save",
  pendingLabel,
  submitVariant = "primary",
  submitClassName,
  submitSize = "md",
  hideSubmit,
  successMessage,
  resetOnSuccess,
  secondaryAction,
  footerNote,
}: {
  action: ServerAction;
  children: ReactNode;
  className?: string;
  submitLabel?: string;
  pendingLabel?: string;
  submitVariant?: "primary" | "secondary" | "danger";
  submitClassName?: string;
  submitSize?: "sm" | "md" | "lg";
  hideSubmit?: boolean;
  successMessage?: string;
  resetOnSuccess?: boolean;
  secondaryAction?: ReactNode;
  footerNote?: ReactNode;
}) {
  const [state, formAction] = useActionState(action, idleState);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const lastHandled = useRef<ActionState | null>(null);

  useEffect(() => {
    if (state === lastHandled.current) return;
    lastHandled.current = state;

    if (state.status === "success" && state.message) {
      toast({ title: state.message, tone: "success" });
      if (resetOnSuccess) formRef.current?.reset();
    }
    if (state.status === "error" && state.message) {
      toast({ title: state.message, tone: "error" });
    }
  }, [state, toast, resetOnSuccess]);

  const fieldErrors = flattenFieldErrors(state.fieldErrors);
  const showAlert = state.status === "error" && Boolean(state.message);

  return (
    <form
      ref={formRef}
      action={formAction}
      className={cn("space-y-5", className)}
      noValidate={false}
    >
      {showAlert ? (
        <Alert tone="danger" title={state.message}>
          {fieldErrors.length > 0 ? (
            <ul className="list-disc space-y-1 pl-4">
              {fieldErrors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          ) : null}
        </Alert>
      ) : null}

      {state.status === "success" && successMessage ? (
        <Alert tone="success">{successMessage}</Alert>
      ) : null}

      {children}

      {hideSubmit ? null : (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <SubmitButton
            variant={submitVariant}
            size={submitSize}
            pendingLabel={pendingLabel}
            className={submitClassName}
          >
            {submitLabel}
          </SubmitButton>
          {secondaryAction}
          {footerNote ? <span className="text-fg-subtle text-xs">{footerNote}</span> : null}
        </div>
      )}
    </form>
  );
}
