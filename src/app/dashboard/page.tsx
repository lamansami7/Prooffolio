import { ArrowRight, BarChart3, ExternalLink, FolderKanban, Paperclip, Plus } from "lucide-react";
import Link from "next/link";
import { ActivityFeed } from "@/components/activity/activity-feed";
import { ProjectCard } from "@/components/projects/project-card";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { EmptyState } from "@/components/ui/empty-state";
import { FlashMessage } from "@/components/ui/flash";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { StatCard } from "@/components/ui/stat-card";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { isDemoMode, siteUrl } from "@/lib/env";
import { formatRelativeTime, percentage, pluralize } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ flash?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const { profile, store } = await ensureProfile(user);
  const [stats, projects, activity, skills, milestones, settings] = await Promise.all([
    store.getDashboardStats(user.id),
    store.listProjects(user.id, { sort: "updated", limit: 4 }),
    store.listActivity(user.id, { limit: 8 }),
    store.listTechnologies(user.id),
    store.listMilestones(user.id),
    store.getPortfolioSettings(user.id),
  ]);

  const activeProjects = projects.filter((project) => project.status === "in_progress");
  const milestonePercent = percentage(stats.milestonesCompleted, stats.milestonesTotal);
  const topSkills = skills.slice(0, 8);
  const portfolioUrl = `${siteUrl}/u/${profile.username}`;

  return (
    <>
      <FlashMessage code={params.flash} />

      <PageHeader
        title={`Welcome back, ${profile.display_name.split(" ")[0]}`}
        description="Everything on this page is calculated from your own records. Nothing here is sampled or invented."
        actions={
          <>
            <ButtonLink href={`/u/${profile.username}`} variant="secondary" size="sm">
              <ExternalLink className="size-3.5" aria-hidden="true" />
              View portfolio
            </ButtonLink>
            <ButtonLink href="/dashboard/projects/new" size="sm">
              <Plus className="size-3.5" aria-hidden="true" />
              New project
            </ButtonLink>
          </>
        }
      />

      {isDemoMode ? (
        <Alert tone="warning" title="You are exploring the demo workspace">
          The data on this page is sample content that ships with the app, stored in memory and
          reset when the server restarts. Connect Supabase to use real accounts and persistence —
          see <code className="font-mono text-xs">docs/DEPLOYMENT.md</code>.
        </Alert>
      ) : null}

      <section aria-labelledby="stats-heading" className="space-y-3">
        <h2 id="stats-heading" className="sr-only">
          Your numbers
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Projects"
            value={stats.projectTotal}
            hint={`${stats.projectPublished} public · ${stats.projectArchived} archived`}
            icon={FolderKanban}
            tone="accent"
          />
          <StatCard
            label="Evidence records"
            value={stats.evidenceTotal}
            hint="Screenshots, test reports, releases, notes"
            icon={Paperclip}
          />
          <StatCard
            label="Milestones"
            value={`${stats.milestonesCompleted}/${stats.milestonesTotal}`}
            hint={stats.milestonesTotal > 0 ? `${milestonePercent}% complete` : "No milestones yet"}
            icon={BarChart3}
            tone="success"
          />
          <StatCard
            label="Portfolio views"
            value={stats.portfolioViews}
            hint={`${pluralize(stats.projectViews, "project view")} recorded`}
            icon={BarChart3}
            footnote={
              <span className="text-fg-subtle">
                {stats.portfolioViews === 0
                  ? "No visits recorded yet. Numbers appear once real visitors arrive."
                  : "Recorded by this app only, with no cookies or stored IP addresses."}
              </span>
            }
          />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="space-y-4" aria-labelledby="recent-projects">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="recent-projects" className="text-fg text-base font-semibold">
                Recent projects
              </h2>
              <p className="text-fg-muted text-xs">Ordered by the last time you changed them.</p>
            </div>
            <Link
              href="/dashboard/projects"
              className="text-accent inline-flex items-center gap-1 text-xs hover:underline"
            >
              All projects
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </div>

          {projects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="size-5" aria-hidden="true" />}
              title="Your portfolio starts with one project"
              description="Add a project with a short summary, the technologies you used and at least one piece of evidence. You can import a repository from GitHub too."
              action={
                <ButtonLink href="/dashboard/projects/new" size="sm">
                  <Plus className="size-3.5" aria-hidden="true" />
                  Create a project
                </ButtonLink>
              }
              secondaryAction={
                <ButtonLink href="/dashboard/projects/new?tab=import" variant="secondary" size="sm">
                  Import from GitHub
                </ButtonLink>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  href={`/dashboard/projects/${project.id}`}
                  compact
                />
              ))}
            </div>
          )}
        </section>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Portfolio status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-fg-muted text-sm">Visibility</span>
                <span
                  className={
                    settings.is_published
                      ? "text-success inline-flex items-center gap-1.5 text-sm font-medium"
                      : "text-fg-muted inline-flex items-center gap-1.5 text-sm font-medium"
                  }
                >
                  <span
                    className={
                      settings.is_published
                        ? "bg-success size-1.5 rounded-full"
                        : "bg-fg-subtle size-1.5 rounded-full"
                    }
                    aria-hidden="true"
                  />
                  {settings.is_published ? "Published" : "Private"}
                </span>
              </div>

              <div className="border-border bg-canvas rounded-lg border p-2.5">
                <p className="text-fg-subtle text-[11px]">Public URL</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="text-fg truncate font-mono text-xs">/u/{profile.username}</code>
                  <CopyButton value={portfolioUrl} label="Copy" />
                </div>
              </div>

              {settings.is_published ? (
                <ButtonLink
                  href={`/u/${profile.username}`}
                  variant="secondary"
                  size="sm"
                  className="w-full"
                >
                  Open public page
                </ButtonLink>
              ) : (
                <ButtonLink href="/dashboard/settings" size="sm" className="w-full">
                  Publish your portfolio
                </ButtonLink>
              )}
              <p className="text-fg-subtle text-[11px] leading-relaxed">
                {stats.projectPublished === 0
                  ? "Publish at least one project before sharing your portfolio."
                  : `${pluralize(stats.projectPublished, "project")} currently visible to visitors.`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              {topSkills.length === 0 ? (
                <p className="text-fg-muted text-sm">
                  No skills recorded yet.{" "}
                  <Link href="/dashboard/skills" className="text-accent hover:underline">
                    Add what you actually use
                  </Link>
                  .
                </p>
              ) : (
                <ul className="space-y-2">
                  {topSkills.map((skill) => (
                    <li key={skill.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-fg-muted truncate">{skill.name}</span>
                      <span className="text-fg-subtle shrink-0 font-mono text-[11px]">
                        {skill.project_count} {skill.project_count === 1 ? "project" : "projects"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href="/dashboard/skills"
                className="text-accent inline-flex items-center gap-1 text-xs hover:underline"
              >
                Manage skills
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {milestones.length === 0 ? (
                <p className="text-fg-muted text-sm">
                  No milestones yet. Break work into steps on any project page.
                </p>
              ) : (
                <>
                  <Progress
                    value={milestonePercent}
                    label="All milestones completed"
                    tone="success"
                  />
                  <ul className="space-y-2">
                    {activeProjects.slice(0, 3).map((project) => (
                      <li key={project.id} className="space-y-1.5">
                        <Link
                          href={`/dashboard/projects/${project.id}`}
                          className="text-fg-muted hover:text-fg flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate">{project.name}</span>
                          <span className="text-fg-subtle font-mono">
                            {project.milestone_completed}/{project.milestone_total}
                          </span>
                        </Link>
                        <Progress
                          value={percentage(project.milestone_completed, project.milestone_total)}
                          label={`${project.name} milestone progress`}
                        />
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <section className="grid gap-5 lg:grid-cols-[1.6fr_1fr]" aria-labelledby="activity-heading">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle id="activity-heading">Recent activity</CardTitle>
            <span className="text-fg-subtle text-[11px]">
              {activity.length > 0
                ? `Last event ${formatRelativeTime(activity[0]!.created_at)}`
                : ""}
            </span>
          </CardHeader>
          <CardContent className="pt-4">
            <ActivityFeed events={activity} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-1.5">
              {[
                { label: "Add a project", href: "/dashboard/projects/new", icon: Plus },
                { label: "Attach evidence", href: "/dashboard/evidence", icon: Paperclip },
                { label: "Update your resume", href: "/dashboard/resume", icon: ArrowRight },
                { label: "Review analytics", href: "/dashboard/analytics", icon: BarChart3 },
                { label: "Portfolio settings", href: "/dashboard/settings", icon: ExternalLink },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-fg-muted hover:bg-surface-hover hover:text-fg flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="text-fg-subtle size-3.5" aria-hidden="true" />
                        {item.label}
                      </span>
                      <ArrowRight className="text-fg-subtle size-3" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </section>
    </>
  );
}
