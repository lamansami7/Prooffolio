"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { idleState, type ActionState } from "@/lib/action-state";
import { cn } from "@/lib/utils";

type ServerAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Destructive action with an explicit confirmation step.
 *
 * Uses the native `<dialog>` element so focus trapping, Escape handling and the
 * backdrop come from the platform rather than re-implemented JavaScript. The
 * dialog only closes after the server confirms the action succeeded.
 */
export function ConfirmDialog({
  action,
  title,
  description,
  confirmLabel,
  triggerLabel,
  triggerClassName,
  triggerVariant = "danger-ghost",
  triggerSize = "sm",
  hiddenFields,
  icon,
  children,
}: {
  action: ServerAction;
  title: string;
  description: string;
  confirmLabel: string;
  triggerLabel: ReactNode;
  triggerClassName?: string;
  triggerVariant?: "danger" | "danger-ghost" | "secondary" | "ghost";
  triggerSize?: "sm" | "md" | "icon-sm";
  hiddenFields?: Record<string, string>;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, idleState);
  const { toast } = useToast();
  // Multiple confirm dialogs can appear on one page; ids must be unique.
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (state.status === "success") {
      // Close through the platform API; the dialog's `onClose` handler keeps
      // React state in sync without a state write inside this effect.
      dialogRef.current?.close();
      toast({ title: state.message ?? "Done.", tone: "success" });
    }
    if (state.status === "error" && state.message) {
      toast({ title: state.message, tone: "error" });
    }
  }, [state, toast]);

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant}
        size={triggerSize}
        className={triggerClassName}
        onClick={() => setOpen(true)}
      >
        {icon}
        {triggerLabel}
      </Button>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setOpen(false);
        }}
        className={cn(
          "border-border-strong bg-surface text-fg shadow-lifted max-w-md rounded-xl border p-0 backdrop:bg-black/60 backdrop:backdrop-blur-sm",
          "open:animate-reveal",
        )}
        aria-labelledby={titleId}
      >
        <form action={formAction} className="space-y-4 p-5">
          {hiddenFields
            ? Object.entries(hiddenFields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))
            : null}

          <div className="flex items-start gap-3">
            <span className="bg-danger-soft text-danger flex size-9 shrink-0 items-center justify-center rounded-full">
              {icon ?? <AlertTriangle className="size-4" aria-hidden="true" />}
            </span>
            <div className="space-y-1">
              <h2 id={titleId} className="text-fg text-sm font-semibold">
                {title}
              </h2>
              <p className="text-fg-muted text-sm leading-relaxed">{description}</p>
            </div>
          </div>

          {children}

          {state.status === "error" && state.message ? (
            <p role="alert" className="text-danger text-xs">
              {state.message}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm" disabled={pending} aria-busy={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {pending ? "Working…" : confirmLabel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
