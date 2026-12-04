import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  info: {
    wrap: "border-info/30 bg-info-soft text-fg",
    icon: Info,
    iconClass: "text-info",
    role: "status",
  },
  success: {
    wrap: "border-success/30 bg-success-soft text-fg",
    icon: CheckCircle2,
    iconClass: "text-success",
    role: "status",
  },
  warning: {
    wrap: "border-warning/30 bg-warning-soft text-fg",
    icon: AlertTriangle,
    iconClass: "text-warning",
    role: "status",
  },
  danger: {
    wrap: "border-danger/30 bg-danger-soft text-fg",
    icon: XCircle,
    iconClass: "text-danger",
    role: "alert",
  },
} as const;

export function Alert({
  tone = "info",
  title,
  children,
  className,
  action,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  const config = tones[tone];
  const Icon = config.icon;

  return (
    <div
      role={config.role}
      className={cn(
        "flex items-start gap-3 rounded-lg border p-3.5 text-sm",
        config.wrap,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", config.iconClass)} aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="text-fg font-medium">{title}</p> : null}
        {children ? <div className="text-fg-muted text-sm leading-relaxed">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
