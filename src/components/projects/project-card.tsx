import { ArrowUpRight, GitBranch, Globe, Paperclip, Sparkles } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProjectCover } from "@/components/projects/project-cover";
import { ProjectStatusBadge } from "@/components/projects/status-badge";
import { TechPills } from "@/components/projects/tech-pills";
import { Badge } from "@/components/ui/badge";
import type { ProjectWithCounts } from "@/lib/types";
import { cn, percentage, safeExternalUrl, truncate } from "@/lib/utils";

/**
 * Project card used across the dashboard and public portfolio.
 *
 * `href` controls whether it links to the private editor or the public project
 * page, so the same component never leaks a dashboard URL to a visitor.
 */
export function ProjectCard({
  project,
  href,
  footer,
  showStatus = true,
  compact = false,
  className,
}: {
  project: ProjectWithCounts;
  href: string;
  footer?: ReactNode;
  showStatus?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const repo = safeExternalUrl(project.repo_url);
  const demo = safeExternalUrl(project.demo_url);
  const milestonePercent = percentage(project.milestone_completed, project.milestone_total);

  return (
    <article
      className={cn(
        "group border-border bg-surface shadow-card hover:border-border-strong flex flex-col overflow-hidden rounded-xl border transition-colors",
        className,
      )}
    >
      <Link
        href={href}
        className="focus-visible:outline-ring block focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <ProjectCover
          name={project.name}
          category={project.category}
          imageUrl={project.image_url}
          size={compact ? "sm" : "md"}
        />
        <div className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-fg group-hover:text-accent text-sm leading-snug font-semibold">
              {project.name}
            </h3>
            {showStatus ? <ProjectStatusBadge status={project.status} /> : null}
          </div>
          <p className="text-fg-muted text-xs leading-relaxed">
            {truncate(project.short_description || "No summary yet.", compact ? 96 : 160)}
          </p>
          <TechPills names={project.technology_names} limit={compact ? 3 : 4} />
        </div>
      </Link>

      <div className="border-border text-fg-subtle mt-auto flex flex-wrap items-center gap-3 border-t px-4 py-2.5 text-[11px]">
        {project.is_featured ? (
          <span className="text-violet inline-flex items-center gap-1">
            <Sparkles className="size-3" aria-hidden="true" />
            Featured
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1" title="Evidence records">
          <Paperclip className="size-3" aria-hidden="true" />
          {project.evidence_count}
        </span>
        {project.milestone_total > 0 ? (
          <span className="inline-flex items-center gap-1" title="Milestones completed">
            {project.milestone_completed}/{project.milestone_total} milestones
          </span>
        ) : null}
        {repo ? (
          <a
            href={repo}
            target="_blank"
            rel="noreferrer noopener"
            className="hover:text-fg inline-flex items-center gap-1 rounded transition-colors"
            aria-label={`${project.name} repository on GitHub`}
          >
            <GitBranch className="size-3" aria-hidden="true" />
            Code
          </a>
        ) : null}
        {demo ? (
          <a
            href={demo}
            target="_blank"
            rel="noreferrer noopener"
            className="hover:text-fg inline-flex items-center gap-1 rounded transition-colors"
            aria-label={`${project.name} live demo`}
          >
            <Globe className="size-3" aria-hidden="true" />
            Live
          </a>
        ) : null}
        {project.source === "github" ? (
          <Badge variant="outline" className="ml-auto px-1.5 py-0 text-[10px]">
            GitHub
            <ArrowUpRight className="size-2.5" aria-hidden="true" />
          </Badge>
        ) : null}
        {footer}
      </div>

      {project.milestone_total > 0 ? (
        <div
          className="bg-surface-hover h-0.5 w-full"
          role="img"
          aria-label={`${milestonePercent}% of milestones completed`}
        >
          <div className="bg-accent h-full" style={{ width: `${milestonePercent}%` }} />
        </div>
      ) : null}
    </article>
  );
}
