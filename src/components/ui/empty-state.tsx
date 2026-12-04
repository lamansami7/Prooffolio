import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-border-strong bg-surface/50 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="border-border bg-surface-raised text-fg-muted flex size-11 items-center justify-center rounded-full border [&_svg]:size-5">
          {icon}
        </div>
      ) : null}
      <div className="space-y-1.5">
        <h3 className="text-fg text-sm font-semibold">{title}</h3>
        <p className="text-fg-muted mx-auto max-w-md text-sm leading-relaxed">{description}</p>
      </div>
      {action || secondaryAction ? (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
