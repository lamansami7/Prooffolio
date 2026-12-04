import { ChevronDown, Link2, PencilLine, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { createSkillAction, deleteSkillAction, updateSkillAction } from "@/app/actions/skills";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import type { TechnologyWithUsage } from "@/services/store/types";
import { formatDate, groupBy, todayISO } from "@/lib/utils";

export const SKILL_CATEGORIES = [
  "Language",
  "Frontend",
  "Backend",
  "Database",
  "Infrastructure",
  "Tools",
  "Data",
  "Design",
  "Other",
] as const;

/**
 * Skills manager.
 *
 * Deliberately has no proficiency slider: Prooffolio shows the projects a skill
 * was used in and the last-used date the user supplies. Nothing here is scored
 * or inferred.
 */
export function SkillManager({ skills }: { skills: TechnologyWithUsage[] }) {
  const grouped = groupBy(skills, (skill) => skill.category);
  const categories = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

  return (
    <div className="space-y-5">
      <section
        aria-labelledby="add-skill-heading"
        className="border-border bg-surface shadow-card rounded-xl border p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="add-skill-heading" className="text-fg text-base font-semibold">
              Add a skill
            </h2>
            <p className="text-fg-muted text-sm">
              Add what you actually use. You can link it to projects from any project page.
            </p>
          </div>
          <span className="border-border bg-canvas text-accent flex size-8 shrink-0 items-center justify-center rounded-lg border">
            <Plus className="size-4" aria-hidden="true" />
          </span>
        </div>

        <ActionForm
          action={createSkillAction}
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end"
          submitLabel="Add skill"
          pendingLabel="Adding…"
          submitSize="sm"
          submitClassName="w-full lg:w-auto"
          resetOnSuccess
        >
          <Field label="Technology" htmlFor="new-skill-name" required>
            <Input
              id="new-skill-name"
              name="name"
              required
              maxLength={60}
              placeholder="e.g. PostgreSQL"
              autoComplete="off"
            />
          </Field>
          <Field label="Category" htmlFor="new-skill-category" required>
            <Select id="new-skill-category" name="category" defaultValue="Other">
              {SKILL_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Last used" htmlFor="new-skill-last-used" optional>
            <Input id="new-skill-last-used" name="lastUsedOn" type="date" max={todayISO()} />
          </Field>
          <div className="flex flex-col gap-3 pb-1">
            <Checkbox
              id="new-skill-public"
              name="isPublic"
              defaultChecked
              label="Show on portfolio"
            />
          </div>
        </ActionForm>
      </section>

      {skills.length === 0 ? (
        <EmptyState
          icon={<Link2 className="size-5" aria-hidden="true" />}
          title="No skills recorded yet"
          description="Add the languages, frameworks and tools you genuinely use. Each one can be linked to the projects where you used it, so visitors see evidence rather than a list of claims."
        />
      ) : (
        <div className="space-y-6">
          {categories.map((category) => (
            <section key={category} aria-labelledby={`category-${category}`} className="space-y-2">
              <div className="flex items-center gap-2">
                <h2 id={`category-${category}`} className="text-fg text-sm font-semibold">
                  {category}
                </h2>
                <span className="border-border bg-surface text-fg-subtle rounded-full border px-1.5 font-mono text-[10px]">
                  {grouped[category]!.length}
                </span>
              </div>

              <ul className="divide-border border-border bg-surface divide-y overflow-hidden rounded-xl border">
                {grouped[category]!.map((skill) => (
                  <li key={skill.id} className="p-3 sm:p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-fg text-sm font-medium">{skill.name}</span>
                          {skill.is_public ? null : (
                            <span className="border-border bg-canvas text-fg-subtle rounded-full border px-1.5 text-[10px] tracking-wider uppercase">
                              Private
                            </span>
                          )}
                        </div>
                        <p className="text-fg-muted text-xs">
                          {skill.project_count === 0 ? (
                            <>Not linked to any project yet.</>
                          ) : (
                            <>
                              Used in {skill.project_count}{" "}
                              {skill.project_count === 1 ? "project" : "projects"}
                              {skill.project_names.length > 0 ? (
                                <span className="text-fg-subtle">
                                  {" "}
                                  · {skill.project_names.join(", ")}
                                </span>
                              ) : null}
                            </>
                          )}
                        </p>
                        <p className="text-fg-subtle text-[11px]">
                          Last used:{" "}
                          <span className="font-mono">
                            {skill.last_used_on ? formatDate(skill.last_used_on) : "not provided"}
                          </span>
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <Link
                          href={`/dashboard/projects?technology=${encodeURIComponent(skill.name)}`}
                          className="border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs transition-colors"
                        >
                          <Link2 className="size-3" aria-hidden="true" />
                          Projects
                        </Link>
                        <ConfirmDialog
                          action={deleteSkillAction}
                          title={`Remove “${skill.name}”?`}
                          description="This removes the skill and its links to projects. The projects and their evidence are not changed."
                          confirmLabel="Remove skill"
                          triggerLabel="Remove"
                          triggerVariant="danger-ghost"
                          triggerSize="sm"
                          hiddenFields={{ id: skill.id }}
                          icon={<Trash2 className="size-3.5" aria-hidden="true" />}
                        />
                      </div>
                    </div>

                    <details className="group border-border bg-canvas/40 mt-3 rounded-lg border">
                      <summary className="text-fg-muted hover:text-fg flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs transition-colors [&::-webkit-details-marker]:hidden">
                        <span className="inline-flex items-center gap-1.5">
                          <PencilLine className="size-3" aria-hidden="true" />
                          Edit skill
                        </span>
                        <ChevronDown
                          className="size-3.5 transition-transform group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <div className="border-border border-t p-3">
                        <ActionForm
                          action={updateSkillAction}
                          className="grid gap-3 sm:grid-cols-2"
                          submitLabel="Save changes"
                          submitSize="sm"
                          pendingLabel="Saving…"
                        >
                          <input type="hidden" name="id" value={skill.id} />
                          <Field label="Technology" htmlFor={`name-${skill.id}`} required>
                            <Input
                              id={`name-${skill.id}`}
                              name="name"
                              defaultValue={skill.name}
                              required
                              maxLength={60}
                            />
                          </Field>
                          <Field label="Category" htmlFor={`category-${skill.id}`} required>
                            <Select
                              id={`category-${skill.id}`}
                              name="category"
                              defaultValue={skill.category}
                            >
                              {SKILL_CATEGORIES.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Field label="Last used" htmlFor={`last-used-${skill.id}`} optional>
                            <Input
                              id={`last-used-${skill.id}`}
                              name="lastUsedOn"
                              type="date"
                              max={todayISO()}
                              defaultValue={skill.last_used_on ?? ""}
                            />
                          </Field>
                          <div className="flex items-end pb-1">
                            <Checkbox
                              id={`public-${skill.id}`}
                              name="isPublic"
                              defaultChecked={skill.is_public}
                              label="Show on portfolio"
                            />
                          </div>
                        </ActionForm>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
