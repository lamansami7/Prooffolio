import { ArrowUpRight, Paperclip, Sparkles } from "lucide-react";
import Link from "next/link";
import { ProjectCover } from "@/components/projects/project-cover";
import { TechPills } from "@/components/projects/tech-pills";
import { Badge } from "@/components/ui/badge";
import type { ProjectWithCounts } from "@/lib/types";
import { cn, percentage, safeExternalUrl, truncate } from "@/lib/utils";

/**
 * Editorial project card for the public portfolio.
 *
 * Links only to the public case-study page; repository and demo links live on
 * that page so visitors stay inside the portfolio while reading.
 */
export function PublicProjectCard({
  project,
  username,
  featured = false,
  index,
  className,
}: {
  project: ProjectWithCounts;
  username: string;
  featured?: boolean;
  index?: number;
  className?: string;
}) {
  const milestonePercent = percentage(project.milestone_completed, project.milestone_total);

  return (
    <article
      className={cn(
        "group border-border bg-surface shadow-card hover:border-border-strong hover:shadow-lifted flex flex-col overflow-hidden rounded-2xl border transition-all duration-200 hover:-translate-y-0.5",
        className,
      )}
    >
      <Link
        href={`/u/${username}/${project.slug}`}
        className="focus-visible:outline-ring flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <ProjectCover
          name={project.name}
          category={undefined}
          imageUrl={safeExternalUrl(project.image_url)}
          size={featured ? "lg" : "md"}
          className="rounded-none"
        />

        <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-fg-subtle text-[10px] font-medium tracking-[0.16em] uppercase">
              {project.category}
            </span>
            <div className="flex items-center gap-2">
              {project.is_featured ? (
                <Badge variant="violet" className="px-2 py-0 text-[10px]">
                  <Sparkles className="size-2.5" aria-hidden="true" />
                  Featured
                </Badge>
              ) : null}
              {typeof index === "number" ? (
                <span className="text-fg-subtle font-mono text-[10px]">
                  {String(index + 1).padStart(2, "0")}
                </span>
              ) : null}
            </div>
          </div>

          <h3
            className={cn(
              "text-fg group-hover:text-accent font-semibold tracking-tight transition-colors",
              featured ? "text-xl sm:text-2xl" : "text-lg",
            )}
          >
            {project.name}
          </h3>

          <p
            className={cn("text-fg-muted text-sm leading-relaxed", featured ? "" : "line-clamp-3")}
          >
            {truncate(project.short_description || "No summary provided.", featured ? 320 : 200)}
          </p>

          <TechPills names={project.technology_names} limit={featured ? 6 : 4} />

          <div className="text-fg-subtle mt-auto flex flex-wrap items-center gap-4 pt-2 text-[11px]">
            <span className="inline-flex items-center gap-1">
              <Paperclip className="size-3" aria-hidden="true" />
              {project.evidence_count} evidence
            </span>
            {project.milestone_total > 0 ? (
              <span>
                {project.milestone_completed}/{project.milestone_total} milestones ·{" "}
                {milestonePercent}%
              </span>
            ) : null}
            <span className="text-accent ml-auto inline-flex items-center gap-1 font-medium">
              Read the case study
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
