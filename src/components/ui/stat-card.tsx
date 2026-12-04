import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  footnote,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  tone?: "default" | "accent" | "success" | "warning";
  footnote?: ReactNode;
}) {
  const toneClass =
    tone === "accent"
      ? "text-accent"
      : tone === "success"
        ? "text-success"
        : tone === "warning"
          ? "text-warning"
          : "text-fg-muted";

  return (
    <div className="border-border bg-surface shadow-card rounded-xl border p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-fg-subtle text-xs font-medium tracking-wider uppercase">{label}</p>
        {Icon ? (
          <span
            className={cn(
              "border-border bg-canvas flex size-8 items-center justify-center rounded-lg border",
              toneClass,
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="text-fg mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-fg-subtle mt-1 text-xs leading-relaxed">{hint}</p> : null}
      {footnote ? <div className="text-fg-subtle mt-2 text-xs">{footnote}</div> : null}
    </div>
  );
}
