import { Info } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { createProjectAction, updateProjectAction } from "@/app/actions/projects";
import { PROJECT_STATUS_OPTIONS } from "@/components/projects/status-badge";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import type { ProjectStatus, ProjectWithCounts } from "@/lib/types";
import type { TechnologyWithUsage } from "@/services/store/types";

export const PROJECT_CATEGORIES = [
  "Web application",
  "Mobile application",
  "API / backend service",
  "Command-line tool",
  "Developer tooling",
  "Data engineering",
  "Machine learning",
  "Design tool",
  "Open source library",
  "Game",
  "Other",
];

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-border bg-surface shadow-card space-y-4 rounded-xl border p-5">
      <div className="space-y-1">
        <h2 className="text-fg text-sm font-semibold">{title}</h2>
        {description ? (
          <p className="text-fg-subtle text-xs leading-relaxed">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/**
 * Create/edit form.
 *
 * Technologies are a checkbox list of the user's existing skills. Free-text
 * additions happen in the dedicated technologies editor on the project page,
 * where the server action trims and drops blank values — a blank text input
 * inside this form would otherwise fail schema validation.
 */
export function ProjectForm({
  project,
  skills,
}: {
  project?: ProjectWithCounts;
  skills: TechnologyWithUsage[];
}) {
  const isEdit = Boolean(project);
  const statusOptions: { value: ProjectStatus; label: string }[] = PROJECT_STATUS_OPTIONS.filter(
    (option) => option.value !== "archived",
  );
  if (!statusOptions.some((option) => option.value === project?.status)) {
    statusOptions.push({ value: "archived", label: "Archived" });
  }

  const categories =
    project?.category && !PROJECT_CATEGORIES.includes(project.category)
      ? [project.category, ...PROJECT_CATEGORIES]
      : PROJECT_CATEGORIES;

  return (
    <ActionForm
      action={isEdit ? updateProjectAction : createProjectAction}
      className="max-w-3xl space-y-5"
      submitLabel={isEdit ? "Save changes" : "Create project"}
      pendingLabel={isEdit ? "Saving…" : "Creating…"}
      footerNote={isEdit ? undefined : "You can publish the project later."}
    >
      {project ? <input type="hidden" name="id" value={project.id} /> : null}

      <FormSection
        title="Basics"
        description="The summary is what visitors read first. Keep it specific: what it does and for whom."
      >
        <Field label="Project name" htmlFor="project-name" required>
          <Input
            id="project-name"
            name="name"
            required
            minLength={2}
            maxLength={120}
            defaultValue={project?.name ?? ""}
            placeholder="Ledgerline"
            autoComplete="off"
          />
        </Field>

        <Field
          label="Short description"
          htmlFor="project-summary"
          required
          hint="One sentence, 10–280 characters. Shown on cards and in search results."
        >
          <Textarea
            id="project-summary"
            name="shortDescription"
            required
            minLength={10}
            maxLength={280}
            rows={2}
            defaultValue={project?.short_description ?? ""}
            placeholder="A personal finance tracker that reconciles bank CSVs and flags duplicate transactions."
          />
        </Field>

        <Field
          label="Detailed description"
          htmlFor="project-description"
          optional
          hint="What problem it solves, how it works and any trade-offs. Plain text; line breaks are preserved."
        >
          <Textarea
            id="project-description"
            name="description"
            rows={8}
            maxLength={20000}
            defaultValue={project?.description ?? ""}
            placeholder="Describe the problem, the approach and the result."
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="project-category" required>
            <Select
              id="project-category"
              name="category"
              defaultValue={project?.category ?? "Web application"}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Status"
            htmlFor="project-status"
            hint={project?.status === "archived" ? "Archived projects stay private." : undefined}
          >
            <Select id="project-status" name="status" defaultValue={project?.status ?? "planning"}>
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </FormSection>

      <FormSection title="Links" description="Only http(s) links are accepted.">
        <Field
          label="Repository URL"
          htmlFor="project-repo"
          optional
          hint={
            project?.source === "github"
              ? "This project was imported from GitHub. Changing the URL re-links the repository, and the next metadata refresh uses the new one."
              : "Link to the source code. GitHub metadata is fetched separately and labelled as external."
          }
        >
          <Input
            id="project-repo"
            name="repoUrl"
            type="url"
            inputMode="url"
            defaultValue={project?.repo_url ?? ""}
            placeholder="https://github.com/you/project"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Live demo URL" htmlFor="project-demo" optional>
            <Input
              id="project-demo"
              name="demoUrl"
              type="url"
              inputMode="url"
              defaultValue={project?.demo_url ?? ""}
              placeholder="https://project.example.com"
            />
          </Field>

          <Field
            label="Cover image URL"
            htmlFor="project-image"
            optional
            hint="A hosted image. Use evidence records for real screenshots."
          >
            <Input
              id="project-image"
              name="imageUrl"
              type="url"
              inputMode="url"
              defaultValue={project?.image_url ?? ""}
              placeholder="https://…/cover.png"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date" htmlFor="project-start" optional>
            <Input
              id="project-start"
              name="startDate"
              type="date"
              defaultValue={project?.start_date ?? ""}
            />
          </Field>

          <Field
            label="Completion date"
            htmlFor="project-completion"
            optional
            hint="Must be on or after the start date."
          >
            <Input
              id="project-completion"
              name="completionDate"
              type="date"
              defaultValue={project?.completion_date ?? ""}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        title="The story"
        description="Optional, but this is the part that makes a portfolio different from a list of links. Write what actually happened."
      >
        <Field label="Challenges encountered" htmlFor="project-challenges" optional>
          <Textarea
            id="project-challenges"
            name="challenges"
            rows={4}
            maxLength={5000}
            defaultValue={project?.challenges ?? ""}
            placeholder="What was genuinely difficult, and why?"
          />
        </Field>

        <Field label="Solutions implemented" htmlFor="project-solutions" optional>
          <Textarea
            id="project-solutions"
            name="solutions"
            rows={4}
            maxLength={5000}
            defaultValue={project?.solutions ?? ""}
            placeholder="What did you change, and what evidence do you have that it worked?"
          />
        </Field>

        <Field label="Lessons learned" htmlFor="project-lessons" optional>
          <Textarea
            id="project-lessons"
            name="lessons"
            rows={3}
            maxLength={5000}
            defaultValue={project?.lessons ?? ""}
            placeholder="What would you do differently next time?"
          />
        </Field>

        <Field label="Future improvements" htmlFor="project-future" optional>
          <Textarea
            id="project-future"
            name="futureImprovements"
            rows={3}
            maxLength={5000}
            defaultValue={project?.future_improvements ?? ""}
            placeholder="What is deliberately unfinished?"
          />
        </Field>
      </FormSection>

      <FormSection
        title="Technologies"
        description="Tick everything this project actually uses. These links power the skills overview and the Explore filters."
      >
        {skills.length === 0 ? (
          <div className="border-border-strong bg-canvas text-fg-muted rounded-lg border border-dashed p-3 text-xs leading-relaxed">
            You have no skills recorded yet.{" "}
            <Link
              href="/dashboard/skills"
              className="text-accent underline-offset-4 hover:underline"
            >
              Add your skills
            </Link>{" "}
            and they will appear here as checkboxes.
          </div>
        ) : (
          <div className="border-border bg-canvas max-h-64 overflow-y-auto rounded-lg border p-3">
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {skills.map((skill) => (
                <li key={skill.id}>
                  <label className="text-fg-muted hover:text-fg flex cursor-pointer items-center gap-2 rounded-md px-1 py-0.5 text-sm">
                    <input
                      type="checkbox"
                      name="technologies"
                      value={skill.name}
                      defaultChecked={project?.technology_names.includes(skill.name) ?? false}
                      className="border-border-strong bg-canvas-elevated focus-visible:outline-ring size-4 rounded accent-[var(--accent-strong)] focus-visible:outline-2 focus-visible:outline-offset-2"
                    />
                    <span className="truncate">{skill.name}</span>
                    <span className="text-fg-subtle ml-auto font-mono text-[10px]">
                      {skill.category}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-fg-subtle flex items-start gap-1.5 text-[11px] leading-relaxed">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Need a technology that is not listed?{" "}
          <Link href="/dashboard/skills" className="text-accent underline-offset-4 hover:underline">
            Add it to your skills
          </Link>{" "}
          and come back, or add it from the project page after saving.
        </p>
      </FormSection>

      <FormSection title="Visibility">
        <div className="space-y-3">
          <Checkbox
            id="project-public"
            name="isPublic"
            label="Show this project on my public portfolio"
            description="Requires your portfolio to be published. Private projects are never exposed to visitors."
            defaultChecked={project?.is_public ?? false}
          />
          <Checkbox
            id="project-featured"
            name="isFeatured"
            label="Feature this project"
            description="Featured projects are pinned to the top of your portfolio."
            defaultChecked={project?.is_featured ?? false}
          />
        </div>

        {project?.source === "github" ? (
          <div className="border-border bg-canvas text-fg-muted flex flex-wrap items-center gap-2 rounded-lg border p-3 text-xs">
            <Badge variant="outline">GitHub-sourced metadata</Badge>
            Repository facts shown on this project come from GitHub and are labelled as such. The
            description and story fields above are written by you.
          </div>
        ) : null}
      </FormSection>
    </ActionForm>
  );
}
