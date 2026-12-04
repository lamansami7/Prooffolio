import {
  CalendarDays,
  CheckCircle2,
  CircleDot,
  ExternalLink,
  GitBranch,
  GitFork,
  Globe,
  Info,
  ListChecks,
  Lock,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Star,
  Tag,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  deleteMilestoneAction,
  createMilestoneAction,
  updateMilestoneStatusAction,
} from "@/app/actions/milestones";
import { refreshRepoMetadataAction } from "@/app/actions/github";
import { setProjectSkillsAction } from "@/app/actions/skills";
import { EvidenceForm } from "@/components/evidence/evidence-form";
import { EvidenceList } from "@/components/evidence/evidence-list";
import { ProjectActions, ProjectVisibilityNote } from "@/components/projects/project-actions";
import { MilestoneStatusBadge, ProjectStatusBadge } from "@/components/projects/status-badge";
import { TechPills } from "@/components/projects/tech-pills";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FlashMessage } from "@/components/ui/flash";
import { Breadcrumbs, PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { isDemoMode, siteUrl } from "@/lib/env";
import type { MilestoneStatus } from "@/lib/types";
import {
  cn,
  formatDate,
  formatRelativeTime,
  percentage,
  safeExternalUrl,
  truncate,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Project" };

function nextMilestoneStep(status: MilestoneStatus): {
  status: MilestoneStatus;
  label: string;
  icon: ReactNode;
} {
  if (status === "completed") {
    return {
      status: "in_progress",
      label: "Reopen",
      icon: <RotateCcw className="size-3" aria-hidden="true" />,
    };
  }
  if (status === "in_progress") {
    return {
      status: "completed",
      label: "Mark complete",
      icon: <CheckCircle2 className="size-3" aria-hidden="true" />,
    };
  }
  return {
    status: "in_progress",
    label: "Start",
    icon: <CircleDot className="size-3" aria-hidden="true" />,
  };
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <dt className="text-fg-subtle shrink-0 text-xs">{label}</dt>
      <dd className="text-fg-muted min-w-0 text-right text-xs">{children}</dd>
    </div>
  );
}

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const flash = Array.isArray(query.flash) ? query.flash[0] : query.flash;

  const user = await requireUser();
  const { profile, store } = await ensureProfile(user);

  const project = await store.getProject(user.id, id);
  if (!project) notFound();

  const [settings, skills, milestones, evidence] = await Promise.all([
    store.getPortfolioSettings(user.id),
    store.listTechnologies(user.id),
    store.listMilestones(user.id, project.id),
    store.listEvidence(user.id, { projectId: project.id }),
  ]);

  const repoUrl = safeExternalUrl(project.repo_url);
  const demoUrl = safeExternalUrl(project.demo_url);
  const meta = project.github_meta;
  const completed = milestones.filter((milestone) => milestone.status === "completed").length;
  const milestonePercent = percentage(completed, milestones.length);
  const linkedTechnologies = new Set(project.technology_names.map((name) => name.toLowerCase()));
  const publicProjectUrl = `${siteUrl}/u/${profile.username}/${project.slug}`;

  return (
    <>
      <Breadcrumbs
        items={[{ label: "Projects", href: "/dashboard/projects" }, { label: project.name }]}
      />

      <FlashMessage code={flash} />

      <PageHeader
        eyebrow={project.category}
        title={project.name}
        description={project.short_description}
        actions={
          <ProjectActions
            project={project}
            username={profile.username}
            portfolioPublished={settings.is_published}
          />
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <ProjectStatusBadge status={project.status} />
          <Badge variant={project.is_public ? "success" : "neutral"}>
            {project.is_public ? (
              <Globe className="size-3" aria-hidden="true" />
            ) : (
              <Lock className="size-3" aria-hidden="true" />
            )}
            {project.is_public ? "Public project" : "Private project"}
          </Badge>
          {project.is_featured ? <Badge variant="violet">Featured</Badge> : null}
          <Badge variant={project.source === "github" ? "outline" : "neutral"}>
            {project.source === "github" ? "Imported from GitHub" : "Created manually"}
          </Badge>
          <span className="text-fg-subtle text-[11px]">
            Updated{" "}
            <time dateTime={project.updated_at}>{formatRelativeTime(project.updated_at)}</time>
          </span>
        </div>
      </PageHeader>

      <ProjectVisibilityNote project={project} portfolioPublished={settings.is_published} />

      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 pt-4">
              {project.description ? (
                <p className="text-fg-muted text-sm leading-relaxed whitespace-pre-line">
                  {project.description}
                </p>
              ) : (
                <p className="text-fg-muted text-sm">
                  No detailed description yet.{" "}
                  <Link
                    href={`/dashboard/projects/${project.id}/edit`}
                    className="text-accent underline-offset-4 hover:underline"
                  >
                    Add one
                  </Link>{" "}
                  to explain the problem and the approach.
                </p>
              )}

              {project.challenges ||
              project.solutions ||
              project.lessons ||
              project.future_improvements ? (
                <div className="border-border grid gap-4 border-t pt-4 sm:grid-cols-2">
                  {project.challenges ? (
                    <div className="space-y-1">
                      <h3 className="text-fg-subtle text-xs font-semibold tracking-wider uppercase">
                        Challenges
                      </h3>
                      <p className="text-fg-muted text-sm leading-relaxed whitespace-pre-line">
                        {project.challenges}
                      </p>
                    </div>
                  ) : null}
                  {project.solutions ? (
                    <div className="space-y-1">
                      <h3 className="text-fg-subtle text-xs font-semibold tracking-wider uppercase">
                        Solutions
                      </h3>
                      <p className="text-fg-muted text-sm leading-relaxed whitespace-pre-line">
                        {project.solutions}
                      </p>
                    </div>
                  ) : null}
                  {project.lessons ? (
                    <div className="space-y-1">
                      <h3 className="text-fg-subtle text-xs font-semibold tracking-wider uppercase">
                        Lessons learned
                      </h3>
                      <p className="text-fg-muted text-sm leading-relaxed whitespace-pre-line">
                        {project.lessons}
                      </p>
                    </div>
                  ) : null}
                  {project.future_improvements ? (
                    <div className="space-y-1">
                      <h3 className="text-fg-subtle text-xs font-semibold tracking-wider uppercase">
                        Future improvements
                      </h3>
                      <p className="text-fg-muted text-sm leading-relaxed whitespace-pre-line">
                        {project.future_improvements}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="border-border flex flex-wrap items-center gap-3 border-t pt-4 text-xs">
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent inline-flex items-center gap-1.5 hover:underline"
                  >
                    <GitBranch className="size-3.5" aria-hidden="true" />
                    Repository
                  </a>
                ) : null}
                {demoUrl ? (
                  <a
                    href={demoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent inline-flex items-center gap-1.5 hover:underline"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    Live demo
                  </a>
                ) : null}
                {project.is_public && settings.is_published ? (
                  <Link
                    href={`/u/${profile.username}/${project.slug}`}
                    className="text-accent inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Globe className="size-3.5" aria-hidden="true" />
                    Public page: <code className="font-mono">{truncate(publicProjectUrl, 48)}</code>
                  </Link>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <GitBranch className="text-fg-subtle size-4" aria-hidden="true" />
                  Repository metadata
                </CardTitle>
                <p className="text-fg-subtle text-xs">
                  Retrieved from GitHub — not written by you.
                </p>
              </div>
              {project.repo_full_name ? (
                <ActionButton
                  action={refreshRepoMetadataAction}
                  fields={{ id: project.id }}
                  variant="outline"
                  label="Refresh"
                  pendingLabel="Refreshing…"
                  icon={<RefreshCw className="size-3" aria-hidden="true" />}
                />
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {isDemoMode && project.source === "github" ? (
                <Alert tone="warning" title="Sample GitHub data — not a live connection">
                  This project was imported from the built-in sample catalogue. No request was made
                  to GitHub, and the stars, forks and languages below are fabricated demo values.
                </Alert>
              ) : null}

              {meta ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: "Stars", value: meta.stars, icon: Star },
                      { label: "Forks", value: meta.forks, icon: GitFork },
                      { label: "Open issues", value: meta.open_issues, icon: Info },
                      { label: "Languages", value: meta.languages.length, icon: Tag },
                    ].map((metric) => {
                      const Icon = metric.icon;
                      return (
                        <div
                          key={metric.label}
                          className="border-border bg-canvas rounded-lg border p-3"
                        >
                          <p className="text-fg-subtle flex items-center gap-1 text-[10px] tracking-wider uppercase">
                            <Icon className="size-3" aria-hidden="true" />
                            {metric.label}
                          </p>
                          <p className="text-fg mt-1 font-mono text-lg font-semibold tabular-nums">
                            {metric.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <dl className="divide-border divide-y text-xs">
                    <DetailRow label="Repository">
                      {safeExternalUrl(meta.html_url) ? (
                        <a
                          href={meta.html_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-accent font-mono hover:underline"
                        >
                          {meta.full_name}
                        </a>
                      ) : (
                        <span className="font-mono">{meta.full_name}</span>
                      )}
                    </DetailRow>
                    <DetailRow label="Default branch">
                      <code className="font-mono">{meta.default_branch}</code>
                    </DetailRow>
                    <DetailRow label="Primary language">{meta.language ?? "—"}</DetailRow>
                    <DetailRow label="Licence">{meta.license ?? "No licence detected"}</DetailRow>
                    <DetailRow label="Visibility">{meta.private ? "Private" : "Public"}</DetailRow>
                    <DetailRow label="Last push on GitHub">{formatDate(meta.pushed_at)}</DetailRow>
                    <DetailRow label="Last updated on GitHub">
                      {formatDate(meta.updated_at)}
                    </DetailRow>
                    <DetailRow label="Fetched by Prooffolio">
                      {project.github_synced_at
                        ? formatRelativeTime(project.github_synced_at)
                        : "—"}
                    </DetailRow>
                  </dl>

                  {meta.languages.length > 0 ? (
                    <div className="space-y-1.5">
                      <h3 className="text-fg-subtle text-xs font-semibold tracking-wider uppercase">
                        Languages reported by GitHub
                      </h3>
                      <TechPills names={meta.languages} limit={8} />
                    </div>
                  ) : null}

                  {meta.topics.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {meta.topics.slice(0, 8).map((topic) => (
                        <Badge key={topic} variant="outline" className="font-mono text-[10px]">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  <p className="text-fg-subtle text-[11px] leading-relaxed">
                    Repository facts above are external and shown as retrieved. Everything else on
                    this page — the description, the story, milestones and evidence — is
                    self-submitted.
                  </p>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-fg-muted text-sm">
                    No GitHub metadata is attached to this project.
                    {project.repo_url
                      ? " Add a repository from the edit page and refresh, or import the repository instead."
                      : " Add a repository URL on the edit page, or import a repository you already own."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <ButtonLink
                      href={`/dashboard/projects/${project.id}/edit`}
                      variant="secondary"
                      size="sm"
                    >
                      Edit project
                    </ButtonLink>
                    <ButtonLink href="/dashboard/projects/new?tab=import" variant="ghost" size="sm">
                      Import from GitHub
                    </ButtonLink>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <ListChecks className="text-fg-subtle size-4" aria-hidden="true" />
                  Milestones
                </CardTitle>
                <p className="text-fg-subtle text-xs">
                  {milestones.length === 0
                    ? "Break the work into steps you can point at."
                    : `${completed} of ${milestones.length} completed`}
                </p>
              </div>
              {milestones.length > 0 ? (
                <div className="w-32">
                  <Progress value={milestonePercent} label="Completed" tone="success" />
                </div>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {milestones.length === 0 ? (
                <p className="border-border-strong bg-canvas/60 text-fg-muted rounded-lg border border-dashed px-4 py-5 text-center text-sm">
                  No milestones yet. Add the first step below — “Project initialised” is a good one.
                </p>
              ) : (
                <ol className="border-border relative space-y-4 border-l pl-5">
                  {milestones.map((milestone) => {
                    const step = nextMilestoneStep(milestone.status);
                    return (
                      <li key={milestone.id} className="relative">
                        <span
                          className={cn(
                            "ring-surface absolute top-1 -left-[1.6rem] size-2.5 rounded-full ring-4",
                            milestone.status === "completed"
                              ? "bg-success"
                              : milestone.status === "in_progress"
                                ? "bg-accent"
                                : "bg-border-strong",
                          )}
                          aria-hidden="true"
                        />
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <p className="text-fg text-sm font-medium">{milestone.title}</p>
                            {milestone.description ? (
                              <p className="text-fg-muted text-xs leading-relaxed">
                                {milestone.description}
                              </p>
                            ) : null}
                            <p className="text-fg-subtle text-[11px]">
                              {milestone.completed_at
                                ? `Completed ${formatDate(milestone.completed_at)}`
                                : milestone.due_on
                                  ? `Due ${formatDate(milestone.due_on)}`
                                  : "No date set"}
                            </p>
                          </div>
                          <MilestoneStatusBadge status={milestone.status} />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <ActionButton
                            action={updateMilestoneStatusAction}
                            fields={{ id: milestone.id, status: step.status }}
                            variant="outline"
                            label={step.label}
                            pendingLabel="Saving…"
                            icon={step.icon}
                          />
                          <ConfirmDialog
                            action={deleteMilestoneAction}
                            title={`Delete “${milestone.title}”?`}
                            description="The milestone is removed from this project's timeline. This cannot be undone."
                            confirmLabel="Delete milestone"
                            triggerLabel="Delete"
                            triggerVariant="danger-ghost"
                            hiddenFields={{ id: milestone.id }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}

              <details className="group border-border bg-canvas rounded-lg border p-3">
                <summary className="text-fg-muted hover:text-fg cursor-pointer list-none text-xs font-medium transition-colors [&::-webkit-details-marker]:hidden">
                  + Add a milestone
                </summary>
                <div className="mt-3">
                  <ActionForm
                    action={createMilestoneAction}
                    submitLabel="Add milestone"
                    submitSize="sm"
                    pendingLabel="Adding…"
                    resetOnSuccess
                  >
                    <input type="hidden" name="projectId" value={project.id} />
                    <Field label="Title" htmlFor="milestone-title" required>
                      <Input
                        id="milestone-title"
                        name="title"
                        required
                        minLength={2}
                        maxLength={120}
                        placeholder="Authentication implemented"
                      />
                    </Field>
                    <Field label="Description" htmlFor="milestone-description" optional>
                      <Textarea
                        id="milestone-description"
                        name="description"
                        rows={2}
                        maxLength={2000}
                        placeholder="What does “done” mean for this step?"
                      />
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Status" htmlFor="milestone-status">
                        <Select id="milestone-status" name="status" defaultValue="pending">
                          <option value="pending">Pending</option>
                          <option value="in_progress">In progress</option>
                          <option value="completed">Completed</option>
                        </Select>
                      </Field>
                      <Field label="Due date" htmlFor="milestone-due" optional>
                        <Input id="milestone-due" name="dueOn" type="date" />
                      </Field>
                    </div>
                    {evidence.length > 0 ? (
                      <Field
                        label="Supporting evidence"
                        htmlFor="milestone-evidence"
                        optional
                        hint="Attach a record from this project. The server verifies it belongs here."
                      >
                        <Select id="milestone-evidence" name="evidenceId" defaultValue="">
                          <option value="">No evidence attached</option>
                          {evidence.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    ) : null}
                  </ActionForm>
                </div>
              </details>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <Paperclip className="text-fg-subtle size-4" aria-hidden="true" />
                  Evidence
                </CardTitle>
                <p className="text-fg-subtle text-xs">
                  {evidence.length === 0
                    ? "Attach something a reviewer can check."
                    : `${evidence.length} record${evidence.length === 1 ? "" : "s"} · ${evidence.filter((item) => item.visibility === "public").length} public`}
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <EvidenceList
                evidence={evidence}
                emptyMessage="No evidence attached yet. Add a test report, a release link or a screenshot."
              />

              <details className="group border-border bg-canvas rounded-lg border p-3">
                <summary className="text-fg-muted hover:text-fg cursor-pointer list-none text-xs font-medium transition-colors [&::-webkit-details-marker]:hidden">
                  + Add evidence
                </summary>
                <div className="mt-3">
                  <EvidenceForm
                    projects={[{ id: project.id, name: project.name }]}
                    defaultProjectId={project.id}
                    idPrefix="project-evidence"
                  />
                </div>
              </details>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <dl className="divide-border divide-y text-xs">
                <DetailRow label="Category">{project.category}</DetailRow>
                <DetailRow label="Status">
                  <ProjectStatusBadge status={project.status} />
                </DetailRow>
                <DetailRow label="Start date">{formatDate(project.start_date)}</DetailRow>
                <DetailRow label="Completion date">{formatDate(project.completion_date)}</DetailRow>
                <DetailRow label="Public slug">
                  <code className="font-mono">{project.slug}</code>
                </DetailRow>
                <DetailRow label="Created">{formatDate(project.created_at)}</DetailRow>
                <DetailRow label="Last updated">{formatDate(project.updated_at)}</DetailRow>
                <DetailRow label="Evidence records">{project.evidence_count}</DetailRow>
                <DetailRow label="Milestones">
                  {project.milestone_completed}/{project.milestone_total}
                </DetailRow>
              </dl>

              <div className="border-border mt-3 flex flex-wrap gap-2 border-t pt-3">
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent inline-flex items-center gap-1 text-xs hover:underline"
                  >
                    <GitBranch className="size-3" aria-hidden="true" />
                    Repository
                  </a>
                ) : null}
                {demoUrl ? (
                  <a
                    href={demoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent inline-flex items-center gap-1 text-xs hover:underline"
                  >
                    <ExternalLink className="size-3" aria-hidden="true" />
                    Live demo
                  </a>
                ) : null}
                <span className="text-fg-subtle inline-flex items-center gap-1 text-xs">
                  <CalendarDays className="size-3" aria-hidden="true" />
                  {formatDate(project.updated_at)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div className="space-y-1">
                <CardTitle>Technologies</CardTitle>
                <p className="text-fg-subtle text-xs">Linked to your skills catalogue.</p>
              </div>
              <Badge variant="neutral">{project.technology_names.length}</Badge>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              {project.technology_names.length > 0 ? (
                <TechPills names={project.technology_names} limit={20} />
              ) : (
                <p className="text-fg-muted text-sm">No technologies linked yet.</p>
              )}

              <details className="group border-border bg-canvas rounded-lg border p-3">
                <summary className="text-fg-muted hover:text-fg cursor-pointer list-none text-xs font-medium transition-colors [&::-webkit-details-marker]:hidden">
                  Edit technologies
                </summary>
                <div className="mt-3">
                  <ActionForm
                    action={setProjectSkillsAction}
                    submitLabel="Save technologies"
                    submitSize="sm"
                    pendingLabel="Saving…"
                  >
                    <input type="hidden" name="projectId" value={project.id} />
                    {skills.length === 0 ? (
                      <p className="text-fg-muted text-xs leading-relaxed">
                        You have no skills yet.{" "}
                        <Link
                          href="/dashboard/skills"
                          className="text-accent underline-offset-4 hover:underline"
                        >
                          Add skills
                        </Link>{" "}
                        first, or type a technology below.
                      </p>
                    ) : (
                      <div className="border-border bg-surface max-h-56 space-y-1.5 overflow-y-auto rounded-md border p-2">
                        {skills.map((skill) => (
                          <label
                            key={skill.id}
                            className="text-fg-muted hover:text-fg flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs"
                          >
                            <input
                              type="checkbox"
                              name="technologies"
                              value={skill.name}
                              defaultChecked={linkedTechnologies.has(skill.name.toLowerCase())}
                              className="border-border-strong bg-canvas-elevated focus-visible:outline-ring size-3.5 rounded accent-[var(--accent-strong)] focus-visible:outline-2 focus-visible:outline-offset-2"
                            />
                            <span className="truncate">{skill.name}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-fg-subtle text-[11px]">
                        Add a technology not in your catalogue (one per field; blank fields are
                        ignored):
                      </p>
                      <Input
                        name="technologies"
                        aria-label="Add technology"
                        placeholder="e.g. Svelte"
                        className="h-8 text-xs"
                      />
                      <Input
                        name="technologies"
                        aria-label="Add another technology"
                        placeholder="e.g. Playwright"
                        className="h-8 text-xs"
                      />
                    </div>
                  </ActionForm>
                </div>
              </details>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Provenance</CardTitle>
            </CardHeader>
            <CardContent className="text-fg-subtle space-y-2 pt-4 text-[11px] leading-relaxed">
              <p className="flex items-start gap-1.5">
                <GitBranch className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Repository facts: retrieved from GitHub and labelled. They are not a verification of
                your skills.
              </p>
              <p className="flex items-start gap-1.5">
                <CircleDot className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Project summary, story, milestones and evidence: self-submitted by you. Links are
                not independently checked.
              </p>
              <p className="flex items-start gap-1.5">
                <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Private projects, private evidence and any attached files are never served to
                visitors.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
