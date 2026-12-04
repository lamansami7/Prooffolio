"use client";

import { Loader2 } from "lucide-react";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { idleState, type ActionState } from "@/lib/action-state";

type ServerAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

/** One-click server action rendered as a form; shows the result as a toast. */
export function ActionButton({
  action,
  fields,
  label,
  pendingLabel,
  variant = "secondary",
  size = "sm",
  icon,
  className,
  title,
  ariaLabel,
}: {
  action: ServerAction;
  fields: Record<string, string>;
  label: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "danger-ghost" | "outline";
  size?: "sm" | "md" | "icon" | "icon-sm";
  icon?: ReactNode;
  className?: string;
  title?: string;
  ariaLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, idleState);
  const { toast } = useToast();
  const handled = useRef<ActionState | null>(null);

  useEffect(() => {
    if (state === handled.current) return;
    handled.current = state;
    if (state.status === "success" && state.message)
      toast({ title: state.message, tone: "success" });
    if (state.status === "error" && state.message) toast({ title: state.message, tone: "error" });
  }, [state, toast]);

  return (
    <form action={formAction} className="inline-flex">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button
        type="submit"
        variant={variant}
        size={size}
        className={className}
        title={title}
        aria-label={ariaLabel}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : icon}
        {pending ? (pendingLabel ?? "Working…") : label}
      </Button>
    </form>
  );
}
