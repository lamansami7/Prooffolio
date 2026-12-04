import { Archive, ArchiveRestore, Eye, EyeOff, Globe, Lock, Pencil, Trash2 } from "lucide-react";
import { redirect } from "next/navigation";
import {
  archiveProjectAction,
  deleteProjectAction,
  toggleProjectVisibilityAction,
} from "@/app/actions/projects";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { ActionState } from "@/lib/action-state";
import type { ProjectWithCounts } from "@/lib/types";

/**
 * Delete from the detail page, then leave the page.
 *
 * The shared action revalidates the list but deliberately does not redirect (it
 * is also used from the list, where staying put is correct). Wrapping it here
 * keeps a deleted project from rendering as a 404 on refresh.
 */
async function deleteProjectAndReturn(
  state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  "use server";
  const result = await deleteProjectAction(state, formData);
  if (result.status === "success") redirect("/dashboard/projects?flash=deleted");
  return result;
}

export function ProjectActions({
  project,
  username,
  portfolioPublished,
}: {
  project: ProjectWithCounts;
  username: string;
  portfolioPublished: boolean;
}) {
  const archived = project.status === "archived" || project.archived_at !== null;
  const publicHref = `/u/${username}/${project.slug}`;
  const canViewPublic = project.is_public && portfolioPublished && !archived;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ButtonLink href={`/dashboard/projects/${project.id}/edit`} variant="secondary" size="sm">
        <Pencil className="size-3.5" aria-hidden="true" />
        Edit project
      </ButtonLink>

      {canViewPublic ? (
        <ButtonLink href={publicHref} variant="ghost" size="sm">
          <Eye className="size-3.5" aria-hidden="true" />
          View public page
        </ButtonLink>
      ) : null}

      {archived ? (
        <ActionButton
          action={archiveProjectAction}
          fields={{ id: project.id, mode: "restore" }}
          variant="secondary"
          label="Restore project"
          pendingLabel="Restoring…"
          icon={<ArchiveRestore className="size-3.5" aria-hidden="true" />}
        />
      ) : (
        <>
          <ActionButton
            action={toggleProjectVisibilityAction}
            fields={{ id: project.id, visibility: project.is_public ? "private" : "public" }}
            variant={project.is_public ? "ghost" : "primary"}
            label={project.is_public ? "Make private" : "Publish project"}
            pendingLabel="Updating…"
            icon={
              project.is_public ? (
                <EyeOff className="size-3.5" aria-hidden="true" />
              ) : (
                <Globe className="size-3.5" aria-hidden="true" />
              )
            }
          />

          <ActionButton
            action={archiveProjectAction}
            fields={{ id: project.id, mode: "archive" }}
            variant="ghost"
            label="Archive"
            pendingLabel="Archiving…"
            icon={<Archive className="size-3.5" aria-hidden="true" />}
          />
        </>
      )}

      <ConfirmDialog
        action={deleteProjectAndReturn}
        title={`Delete “${project.name}”?`}
        description="This permanently deletes the project, its evidence records, milestones and attached files. Archiving keeps everything and can be undone."
        confirmLabel="Delete permanently"
        triggerLabel="Delete"
        triggerVariant="danger-ghost"
        hiddenFields={{ id: project.id }}
        icon={<Trash2 className="size-4" aria-hidden="true" />}
      />
    </div>
  );
}

/** Small status strip that shows exactly how visible this project is. */
export function ProjectVisibilityNote({
  project,
  portfolioPublished,
}: {
  project: ProjectWithCounts;
  portfolioPublished: boolean;
}) {
  if (project.is_public && portfolioPublished) {
    return (
      <p className="border-success/30 bg-success-soft text-fg-muted flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed">
        <Globe className="text-success mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        This project is visible on your published portfolio.
      </p>
    );
  }
  if (project.is_public) {
    return (
      <p className="border-warning/30 bg-warning-soft text-fg-muted flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed">
        <Lock className="text-warning mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        The project is marked public, but your portfolio is not published yet — visitors cannot see
        it until you publish the portfolio.
      </p>
    );
  }
  return (
    <p className="border-border bg-canvas text-fg-muted flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed">
      <Lock className="text-fg-subtle mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      This project is private. Only you can see it.
    </p>
  );
}
