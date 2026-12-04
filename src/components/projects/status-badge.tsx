import { Archive, CircleDashed, CircleDot, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { MilestoneStatus, ProjectStatus } from "@/lib/types";

const PROJECT_STATUS = {
  planning: { label: "Planning", variant: "neutral", icon: CircleDashed },
  in_progress: { label: "In progress", variant: "accent", icon: CircleDot },
  completed: { label: "Completed", variant: "success", icon: CheckCircle2 },
  archived: { label: "Archived", variant: "outline", icon: Archive },
} as const;

/** Status always pairs an icon and a label, so colour is never the only cue. */
export function ProjectStatusBadge({
  status,
  className,
}: {
  status: ProjectStatus;
  className?: string;
}) {
  const config = PROJECT_STATUS[status];
  const Icon = config.icon;
  return (
    <Badge variant={config.variant} className={className}>
      <Icon className="size-3" aria-hidden="true" />
      {config.label}
    </Badge>
  );
}

const MILESTONE_STATUS = {
  pending: { label: "Pending", variant: "neutral", icon: CircleDashed },
  in_progress: { label: "In progress", variant: "accent", icon: CircleDot },
  completed: { label: "Completed", variant: "success", icon: CheckCircle2 },
} as const;

export function MilestoneStatusBadge({ status }: { status: MilestoneStatus }) {
  const config = MILESTONE_STATUS[status];
  const Icon = config.icon;
  return (
    <Badge variant={config.variant}>
      <Icon className="size-3" aria-hidden="true" />
      {config.label}
    </Badge>
  );
}

export const PROJECT_STATUS_OPTIONS = Object.entries(PROJECT_STATUS).map(([value, config]) => ({
  value: value as ProjectStatus,
  label: config.label,
}));
