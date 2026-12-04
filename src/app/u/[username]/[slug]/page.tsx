import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  GitBranch,
  GitFork,
  Globe,
  Star,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ViewTracker } from "@/components/analytics/view-tracker";
import { ProjectStatusBadge } from "@/components/projects/status-badge";
import { TechPills } from "@/components/projects/tech-pills";
import { EvidenceGallery } from "@/components/portfolio/evidence-gallery";
import {
  MilestonesSection,
  PortfolioSection,
  RichText,
} from "@/components/portfolio/portfolio-sections";
import { ButtonLink } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme";
import type { GithubRepoMeta } from "@/lib/types";
import { siteUrl } from "@/lib/env";
import { formatDate, formatDateRange, safeExternalUrl, truncate } from "@/lib/utils";
import { getDataStore } from "@/services/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = { params: Promise<{ username: string; slug: string }> };

/**
 * Public project case study.
 *
 * Visibility is decided by `getPublicProject`, which re-checks the portfolio
 * publication flag, the project's public flag and its status. A private or
 * archived project resolves to a 404 here regardless of anything in the URL.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username, slug } = await params;
  const store = await getDataStore();
  const result = await store.getPublicProject(username, slug);

  if (!result) {
    return { title: "Project not available", robots: { index: false, follow: false } };
  }

  const { portfolio, project } = result;
  const title = `${project.name} — ${portfolio.profile.display_name}`;
  const description =
    project.short_description ||
    truncate(project.description, 160) ||
    `${project.name}, a project in ${portfolio.profile.display_name}'s portfolio.`;
  const url = `${siteUrl}/u/${portfolio.profile.username}/${project.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      siteName: "Prooffolio",
    },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export default async function PublicProjectPage({ params }: PageProps) {
  const { username, slug } = await params;
  const store = await getDataStore();
  const result = await store.getPublicProject(username, slug);
  if (!result) notFound();

  const { portfolio, project } = result;
  const { profile } = portfolio;

  const repo = safeExternalUrl(project.repo_url);
  const demo = safeExternalUrl(project.demo_url);
  const evidence = portfolio.evidence.filter((item) => item.project_id === project.id);
  const milestones = portfolio.milestones.filter((item) => item.project_id === project.id);

  const narrative = [
    { id: "overview", title: "Overview", text: project.description || project.short_description },
    { id: "challenges", title: "Challenges", text: project.challenges },
    { id: "solutions", title: "Solutions", text: project.solutions },
    { id: "lessons", title: "Lessons learned", text: project.lessons },
    { id: "next", title: "Future improvements", text: project.future_improvements },
  ].filter((section) => Boolean(section.text && section.text.trim().length > 0));

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border/70 bg-canvas/85 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="container-page flex h-14 items-center justify-between gap-3">
          <Link
            href={`/u/${profile.username}`}
            className="text-fg-muted hover:text-fg inline-flex items-center gap-1.5 rounded-md text-xs transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {profile.display_name}
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="text-fg inline-flex items-center gap-2 rounded-md text-sm font-semibold"
              aria-label="Prooffolio home"
            >
              <LogoMark className="size-5" />
              <span className="hidden sm:inline">Prooffolio</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        <ViewTracker
          username={profile.username}
          projectSlug={project.slug}
          path={`/u/${profile.username}/${project.slug}`}
        />

        <section className="border-border relative overflow-hidden border-b">
          <div
            className="grid-backdrop pointer-events-none absolute inset-0 opacity-40"
            aria-hidden="true"
          />
          <div className="container-page relative py-10 sm:py-14">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/u/${profile.username}`}
                  className="text-fg-subtle hover:text-fg text-[10px] font-medium tracking-[0.18em] uppercase transition-colors"
                >
                  {profile.display_name}
                </Link>
                <span aria-hidden="true" className="text-border-strong">
                  /
                </span>
                <span className="text-fg-subtle text-[10px] font-medium tracking-[0.18em] uppercase">
                  {project.category}
                </span>
                <ProjectStatusBadge status={project.status} />
              </div>

              <h1 className="text-fg text-3xl font-semibold tracking-tight sm:text-4xl">
                {project.name}
              </h1>
              <p className="text-fg-muted max-w-2xl text-base leading-relaxed">
                {project.short_description}
              </p>

              <div className="text-fg-muted flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                {project.start_date || project.completion_date ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="text-fg-subtle size-3.5" aria-hidden="true" />
                    {formatDateRange(project.start_date, project.completion_date)}
                  </span>
                ) : null}
                {repo ? (
                  <a
                    href={repo}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                  >
                    <GitBranch className="size-3.5" aria-hidden="true" />
                    Repository
                  </a>
                ) : null}
                {demo ? (
                  <a
                    href={demo}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                  >
                    <Globe className="size-3.5" aria-hidden="true" />
                    Live demo
                  </a>
                ) : null}
              </div>

              <TechPills names={project.technology_names} limit={10} />
            </div>
          </div>
        </section>

        <div className="container-page grid gap-10 py-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-14">
          <div className="min-w-0 space-y-10 sm:space-y-12">
            {narrative.map((section, index) => (
              <PortfolioSection
                key={section.id}
                id={section.id}
                index={String(index + 1).padStart(2, "0")}
                title={section.title}
              >
                <RichText text={section.text} className="max-w-2xl text-[15px]" />
              </PortfolioSection>
            ))}

            {evidence.length > 0 ? (
              <PortfolioSection id="evidence" title="Evidence">
                <EvidenceGallery evidence={evidence} projects={[project]} />
              </PortfolioSection>
            ) : null}

            {milestones.length > 0 ? (
              <PortfolioSection id="milestones" title="Milestones">
                <MilestonesSection
                  milestones={milestones}
                  evidence={evidence}
                  projects={[project]}
                  username={profile.username}
                />
              </PortfolioSection>
            ) : null}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="border-border bg-surface rounded-xl border p-4">
              <h2 className="text-fg-subtle text-[10px] font-medium tracking-[0.16em] uppercase">
                Project facts
              </h2>
              <dl className="mt-3 space-y-3">
                <Fact label="Status" value={<ProjectStatusBadge status={project.status} />} />
                <Fact
                  label="Category"
                  value={<span className="text-fg">{project.category}</span>}
                />
                <Fact
                  label="Timeline"
                  value={
                    <span className="text-fg font-mono text-xs">
                      {formatDateRange(project.start_date, project.completion_date)}
                    </span>
                  }
                />
                <Fact
                  label="Evidence"
                  value={
                    <span className="text-fg font-mono text-xs">{evidence.length} public</span>
                  }
                />
                <Fact
                  label="Milestones"
                  value={
                    <span className="text-fg font-mono text-xs">
                      {project.milestone_completed}/{project.milestone_total || 0}
                    </span>
                  }
                />
                {project.completion_date ? (
                  <Fact
                    label="Completed"
                    value={<span className="text-fg">{formatDate(project.completion_date)}</span>}
                  />
                ) : null}
              </dl>
            </div>

            {project.source === "github" && project.github_meta ? (
              <GitHubMetadata meta={project.github_meta} />
            ) : null}

            <div className="border-border bg-surface rounded-xl border p-4">
              <p className="text-fg-muted text-xs leading-relaxed">
                Every claim on this page was entered by {profile.display_name}. Prooffolio hosts the
                portfolio and does not verify third-party statements.
              </p>
              <ButtonLink
                href={`/u/${profile.username}`}
                variant="secondary"
                size="sm"
                className="mt-3 w-full"
              >
                Back to portfolio
              </ButtonLink>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-border bg-canvas-elevated/50 border-t">
        <div className="container-page flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-fg-subtle text-xs">
            {project.name} by{" "}
            <Link href={`/u/${profile.username}`} className="text-fg-muted hover:text-fg">
              {profile.display_name}
            </Link>
          </p>
          <div className="flex items-center gap-2">
            <ButtonLink href={`/u/${profile.username}`} variant="ghost" size="sm">
              All projects
            </ButtonLink>
            <ButtonLink href="/signup" size="sm">
              Build your own portfolio
            </ButtonLink>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-fg-subtle text-[11px]">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}

/** GitHub metadata, explicitly labelled as retrieved rather than authored. */
function GitHubMetadata({ meta }: { meta: GithubRepoMeta }) {
  const url = safeExternalUrl(meta.html_url);
  const languages = Array.isArray(meta.languages) ? meta.languages : [];

  return (
    <div className="border-border bg-surface rounded-xl border p-4">
      <div className="flex items-center gap-2">
        <GitBranch className="text-fg-subtle size-3.5" aria-hidden="true" />
        <h2 className="text-fg-subtle text-[10px] font-medium tracking-[0.16em] uppercase">
          Retrieved from GitHub
        </h2>
      </div>
      <p className="text-fg mt-2 truncate font-mono text-xs">{meta.full_name}</p>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="border-border bg-canvas rounded-md border px-2 py-1.5">
          <dt className="text-fg-subtle flex items-center gap-1 text-[10px]">
            <Star className="size-3" aria-hidden="true" />
            Stars
          </dt>
          <dd className="text-fg font-mono text-sm">{meta.stars}</dd>
        </div>
        <div className="border-border bg-canvas rounded-md border px-2 py-1.5">
          <dt className="text-fg-subtle flex items-center gap-1 text-[10px]">
            <GitFork className="size-3" aria-hidden="true" />
            Forks
          </dt>
          <dd className="text-fg font-mono text-sm">{meta.forks}</dd>
        </div>
      </dl>

      <dl className="mt-3 space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-fg-subtle">Default branch</dt>
          <dd className="text-fg font-mono">{meta.default_branch}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-fg-subtle">Last updated</dt>
          <dd className="text-fg">{formatDate(meta.updated_at)}</dd>
        </div>
        {meta.license ? (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-fg-subtle">Licence</dt>
            <dd className="text-fg">{meta.license}</dd>
          </div>
        ) : null}
      </dl>

      {languages.length > 0 ? (
        <div className="mt-3">
          <p className="text-fg-subtle text-[10px] tracking-wider uppercase">Languages</p>
          <p className="text-fg-muted mt-1 text-xs">{languages.slice(0, 5).join(" · ")}</p>
        </div>
      ) : null}

      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className="text-accent mt-3 inline-flex items-center gap-1 text-xs underline-offset-4 hover:underline"
        >
          <ExternalLink className="size-3" aria-hidden="true" />
          View repository
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </a>
      ) : null}

      <p className="text-fg-subtle mt-3 text-[10px] leading-relaxed">
        These figures were synced from the GitHub REST API. Prooffolio displays them as-is and does
        not review the code in the repository.
      </p>
    </div>
  );
}
