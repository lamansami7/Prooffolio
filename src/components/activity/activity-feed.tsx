import {
  Archive,
  CheckCircle2,
  FlaskConical,
  FolderPlus,
  GitBranch,
  Globe,
  ListChecks,
  PencilLine,
  Paperclip,
  Plus,
  Unplug,
  Upload,
} from "lucide-react";
import type { ActivityEvent, ActivityType } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

const ICONS: Record<ActivityType, typeof Plus> = {
  project_created: FolderPlus,
  project_updated: PencilLine,
  project_published: Globe,
  project_unpublished: Archive,
  project_archived: Archive,
  project_deleted: Archive,
  evidence_added: Paperclip,
  evidence_removed: Paperclip,
  milestone_completed: CheckCircle2,
  milestone_created: ListChecks,
  github_connected: GitBranch,
  github_disconnected: Unplug,
  github_refreshed: GitBranch,
  portfolio_published: Globe,
  portfolio_unpublished: Globe,
  resume_updated: PencilLine,
  technology_added: FlaskConical,
};

/**
 * Activity feed built exclusively from recorded events.
 * No placeholder or generated entries: an empty list means nothing happened.
 */
export function ActivityFeed({
  events,
  emptyMessage = "No activity recorded yet. Creating a project starts the log.",
  showProject = true,
}: {
  events: ActivityEvent[];
  emptyMessage?: string;
  showProject?: boolean;
}) {
  if (events.length === 0) {
    return <p className="text-fg-muted text-sm">{emptyMessage}</p>;
  }

  return (
    <ol className="space-y-3">
      {events.map((event) => {
        const Icon = ICONS[event.type] ?? Upload;
        return (
          <li key={event.id} className="flex items-start gap-3">
            <span className="border-border bg-canvas text-fg-subtle mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border">
              <Icon className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-fg text-sm leading-snug">{event.message}</p>
              <p className="text-fg-subtle mt-0.5 text-[11px]">
                <time dateTime={event.created_at}>{formatRelativeTime(event.created_at)}</time>
                {showProject && event.project_id ? " · project activity" : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
