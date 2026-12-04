import { CalendarDays, Check, ListChecks, Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  createMilestoneAction,
  deleteMilestoneAction,
  updateMilestoneStatusAction,
} from "@/app/actions/milestones";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { MilestoneStatusBadge } from "@/components/projects/status-badge";
import { Progress } from "@/components/ui/progress";
import type { Evidence, Milestone, ProjectWithCounts } from "@/lib/types";
import { formatDate, percentage, pluralize, safeExternalUrl } from "@/lib/utils";

/**
 * Milestone board grouped by project.
 *
 * Status changes are individual server actions, so every transition is
 * authorised and recorded on the server rather than inferred in the browser.
 */
export function MilestoneBoard({
  milestones,
  projects,
  evidence,
}: {
  milestones: Milestone[];
  projects: ProjectWithCounts[];
  evidence: Evidence[];
}) {
  const total = milestones.length;
  const completed = milestones.filter((milestone) => milestone.status === "completed").length;
  const inProgress = milestones.filter((milestone) => milestone.status === "in_progress").length;
  const percent = percentage(completed, total);
  const selectableProjects = projects.filter((project) => project.status !== "archived");

  const byProject = new Map<string, Milestone[]>();
  for (const milestone of milestones) {
    byProject.set(milestone.project_id, [
      ...(byProject.get(milestone.project_id) ?? []),
      milestone,
    ]);
  }
  const evidenceById = new Map(evidence.map((item) => [item.id, item]));
  const orderedProjects = projects.filter((project) => byProject.has(project.id));

  return (
    <div className="space-y-5">
      <div className="border-border bg-surface shadow-card grid gap-4 rounded-xl border p-5 sm:grid-cols-[1.2fr_1fr] sm:items-center">
        <div className="space-y-2">
          <Progress value={percent} label="Milestones completed" tone="success" />
          <p className="text-fg-subtle text-xs leading-relaxed">
            {total === 0
              ? "No milestones yet — add the first step below."
              : `${completed} of ${pluralize(total, "milestone")} completed · ${inProgress} in progress.`}
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: "Completed", value: completed },
            { label: "In progress", value: inProgress },
            { label: "Pending", value: total - completed - inProgress },
          ].map((item) => (
            <div key={item.label} className="border-border bg-canvas rounded-lg border px-2 py-2">
              <dt className="text-fg-subtle text-[10px] tracking-wider uppercase">{item.label}</dt>
              <dd className="text-fg mt-1 font-mono text-lg font-semibold tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <section
        aria-labelledby="add-milestone-heading"
        className="border-border bg-surface shadow-card rounded-xl border p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="add-milestone-heading" className="text-fg text-base font-semibold">
              Add a milestone
            </h2>
            <p className="text-fg-muted text-sm">
              Break a project into steps you can actually verify, such as “Tests passing in CI”.
            </p>
          </div>
          <span className="border-border bg-canvas text-accent flex size-8 shrink-0 items-center justify-center rounded-lg border">
            <Plus className="size-4" aria-hidden="true" />
          </span>
        </div>

        {selectableProjects.length === 0 ? (
          <EmptyState
            className="mt-4 py-8"
            icon={<ListChecks className="size-5" aria-hidden="true" />}
            title="Create a project first"
            description="Milestones belong to a project. Add one, then come back to plan the steps."
            action={
              <ButtonLink href="/dashboard/projects/new" size="sm">
                Create a project
              </ButtonLink>
            }
          />
        ) : (
          <ActionForm
            action={createMilestoneAction}
            className="mt-4 grid gap-4 sm:grid-cols-2"
            submitLabel="Add milestone"
            pendingLabel="Adding…"
            submitSize="sm"
            resetOnSuccess
          >
            <Field label="Project" htmlFor="milestone-project" required>
              <Select id="milestone-project" name="projectId" required defaultValue="">
                <option value="" disabled>
                  Choose a project
                </option>
                {selectableProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Title" htmlFor="milestone-title" required>
              <Input
                id="milestone-title"
                name="title"
                required
                maxLength={120}
                placeholder="e.g. Authentication implemented"
              />
            </Field>
            <Field
              label="Description"
              htmlFor="milestone-description"
              optional
              className="sm:col-span-2"
            >
              <Textarea
                id="milestone-description"
                name="description"
                rows={2}
                maxLength={2000}
                placeholder="What does “done” mean for this step?"
              />
            </Field>
            <Field label="Status" htmlFor="milestone-status" required>
              <Select id="milestone-status" name="status" defaultValue="pending">
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </Select>
            </Field>
            <Field label="Due date" htmlFor="milestone-due" optional>
              <Input id="milestone-due" name="dueOn" type="date" />
            </Field>
            <Field
              label="Supporting evidence"
              htmlFor="milestone-evidence"
              optional
              className="sm:col-span-2"
              hint="Link a record you already uploaded. It must belong to the same project."
            >
              <Select id="milestone-evidence" name="evidenceId" defaultValue="">
                <option value="">No evidence attached</option>
                {projects.map((project) => {
                  const options = evidence.filter((item) => item.project_id === project.id);
                  if (options.length === 0) return null;
                  return (
                    <optgroup key={project.id} label={project.name}>
                      {options.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </Select>
            </Field>
          </ActionForm>
        )}
      </section>

      {orderedProjects.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="size-5" aria-hidden="true" />}
          title="No milestones yet"
          description="Milestones turn a project into a visible timeline. They appear on your public portfolio only when the project is public and you have milestones enabled."
        />
      ) : (
        <div className="space-y-5">
          {orderedProjects.map((project) => {
            const items = (byProject.get(project.id) ?? []).sort(
              (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at),
            );
            const done = items.filter((item) => item.status === "completed").length;

            return (
              <section
                key={project.id}
                aria-labelledby={`project-${project.id}`}
                className="border-border bg-surface shadow-card overflow-hidden rounded-xl border"
              >
                <div className="border-border flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <Link
                      id={`project-${project.id}`}
                      href={`/dashboard/projects/${project.id}`}
                      className="text-fg hover:text-accent truncate text-sm font-semibold"
                    >
                      {project.name}
                    </Link>
                    <Badge variant={project.is_public ? "success" : "outline"}>
                      {project.is_public ? "Public" : "Private"}
                    </Badge>
                  </div>
                  <span className="text-fg-subtle font-mono text-[11px]">
                    {done}/{items.length} complete
                  </span>
                </div>

                <ul className="divide-border divide-y">
                  {items.map((milestone) => {
                    const attached = milestone.evidence_id
                      ? (evidenceById.get(milestone.evidence_id) ?? null)
                      : null;
                    const attachedHref = attached
                      ? attached.file_path
                        ? `/api/evidence/${attached.id}/file`
                        : safeExternalUrl(attached.url)
                      : null;
                    return (
                      <li key={milestone.id} className="px-4 py-3 sm:px-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-fg text-sm font-medium">{milestone.title}</span>
                              <MilestoneStatusBadge status={milestone.status} />
                            </div>
                            {milestone.description ? (
                              <p className="text-fg-muted max-w-2xl text-xs leading-relaxed">
                                {milestone.description}
                              </p>
                            ) : null}
                            <p className="text-fg-subtle flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                              {milestone.due_on ? (
                                <span className="inline-flex items-center gap-1">
                                  <CalendarDays className="size-3" aria-hidden="true" />
                                  Due {formatDate(milestone.due_on)}
                                </span>
                              ) : null}
                              {milestone.completed_at ? (
                                <span className="text-success inline-flex items-center gap-1">
                                  <Check className="size-3" aria-hidden="true" />
                                  Completed {formatDate(milestone.completed_at)}
                                </span>
                              ) : null}
                            </p>
                            {attached ? (
                              <p className="text-fg-subtle text-[11px]">
                                Evidence:{" "}
                                {attachedHref ? (
                                  <a
                                    href={attachedHref}
                                    className="text-accent hover:underline"
                                    {...(attached.file_path
                                      ? {}
                                      : { target: "_blank", rel: "noreferrer noopener" })}
                                  >
                                    {attached.title}
                                  </a>
                                ) : (
                                  attached.title
                                )}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {milestone.status === "pending" ? (
                              <ActionButton
                                action={updateMilestoneStatusAction}
                                fields={{ id: milestone.id, status: "in_progress" }}
                                label="Start"
                                icon={<Play className="size-3" aria-hidden="true" />}
                                variant="secondary"
                                size="sm"
                              />
                            ) : null}
                            {milestone.status !== "completed" ? (
                              <ActionButton
                                action={updateMilestoneStatusAction}
                                fields={{ id: milestone.id, status: "completed" }}
                                label="Complete"
                                icon={<Check className="size-3" aria-hidden="true" />}
                                variant="primary"
                                size="sm"
                                pendingLabel="Saving…"
                              />
                            ) : (
                              <ActionButton
                                action={updateMilestoneStatusAction}
                                fields={{ id: milestone.id, status: "pending" }}
                                label="Reopen"
                                icon={<RotateCcw className="size-3" aria-hidden="true" />}
                                variant="ghost"
                                size="sm"
                              />
                            )}
                            <ConfirmDialog
                              action={deleteMilestoneAction}
                              title={`Delete “${milestone.title}”?`}
                              description="This removes the milestone from the timeline. The project and its evidence are not affected."
                              confirmLabel="Delete milestone"
                              triggerLabel="Delete"
                              triggerVariant="danger-ghost"
                              triggerSize="sm"
                              hiddenFields={{ id: milestone.id }}
                              icon={<Trash2 className="size-3.5" aria-hidden="true" />}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
