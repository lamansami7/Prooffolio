import { BarChart3, FolderKanban, GitBranch, Paperclip, Sparkles } from "lucide-react";
import Link from "next/link";
import { ProjectCard } from "@/components/projects/project-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { StatCard } from "@/components/ui/stat-card";
import type { ProjectWithCounts } from "@/lib/types";

/**
 * Sample records for the marketing preview.
 *
 * These are fabricated so the interface can be shown before anyone signs up.
 * They are never presented as real users and are labelled as sample data in the
 * UI. The cards intentionally have no repository or demo links: a preview must
 * not send visitors to external URLs that have nothing behind them.
 */
function sampleProject(input: {
  name: string;
  slug: string;
  shortDescription: string;
  category: string;
  technologies: string[];
  evidenceCount: number;
  milestones: [number, number];
  status?: ProjectWithCounts["status"];
}): ProjectWithCounts {
  return {
    id: `sample-${input.slug}`,
    user_id: "sample-data",
    name: input.name,
    slug: input.slug,
    short_description: input.shortDescription,
    description: "",
    category: input.category,
    status: input.status ?? "completed",
    repo_url: null,
    repo_full_name: null,
    demo_url: null,
    image_url: null,
    start_date: null,
    completion_date: null,
    challenges: null,
    solutions: null,
    lessons: null,
    future_improvements: null,
    is_public: true,
    is_featured: false,
    source: "manual",
    github_meta: null,
    github_synced_at: null,
    archived_at: null,
    sort_order: 1,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    technology_names: input.technologies,
    evidence_count: input.evidenceCount,
    milestone_total: input.milestones[1],
    milestone_completed: input.milestones[0],
  };
}

const SAMPLE_PROJECTS: ProjectWithCounts[] = [
  sampleProject({
    name: "Ledgerline",
    slug: "ledgerline",
    shortDescription:
      "A personal finance tracker that reconciles bank CSVs and flags duplicate transactions.",
    category: "Web application",
    technologies: ["TypeScript", "Next.js", "PostgreSQL", "SQL"],
    evidenceCount: 3,
    milestones: [5, 5],
  }),
  sampleProject({
    name: "Signalscope",
    slug: "signalscope",
    shortDescription:
      "A lightweight observability dashboard for teams that do not want a full APM suite.",
    category: "Developer tooling",
    technologies: ["React", "Node.js", "PostgreSQL", "Docker"],
    evidenceCount: 2,
    milestones: [2, 4],
    status: "in_progress",
  }),
];

export function HeroPreview() {
  return (
    <figure className="relative">
      <h2 className="sr-only">Product interface preview</h2>
      <div
        className="from-accent/12 to-violet/10 pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr via-transparent blur-2xl"
        aria-hidden="true"
      />

      <div className="border-border-strong bg-canvas-elevated shadow-lifted overflow-hidden rounded-2xl border">
        {/* Faux window chrome: purely decorative, not a control. */}
        <div
          className="border-border bg-surface flex items-center gap-2 border-b px-3 py-2"
          aria-hidden="true"
        >
          <span className="flex gap-1.5">
            <span className="bg-border-strong size-2 rounded-full" />
            <span className="bg-border-strong size-2 rounded-full" />
            <span className="bg-border-strong size-2 rounded-full" />
          </span>
          <span className="border-border bg-canvas text-fg-subtle ml-1 flex-1 truncate rounded-md border px-2 py-1 font-mono text-[10px]">
            prooffolio.app/dashboard
          </span>
          <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">
            Preview
          </Badge>
        </div>

        <div className="bg-canvas/70 space-y-3 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div>
              <p className="text-fg-subtle text-[10px] tracking-wider uppercase">Workspace</p>
              <p className="text-fg text-sm font-medium">Overview</p>
            </div>
            <span className="border-border bg-surface text-fg-muted inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px]">
              <GitBranch className="size-3" aria-hidden="true" />
              GitHub linked
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <StatCard
              label="Projects"
              value={4}
              hint="3 public · 1 private"
              icon={FolderKanban}
              tone="accent"
            />
            <StatCard label="Evidence" value={11} hint="Tests, releases, notes" icon={Paperclip} />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {SAMPLE_PROJECTS.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                href="/dashboard"
                compact
                className="shadow-none"
              />
            ))}
          </div>

          <Card className="shadow-none">
            <CardHeader className="flex-row items-center justify-between p-3.5 pb-0">
              <CardTitle className="text-xs">Delivery progress</CardTitle>
              <Badge variant="neutral" className="px-1.5 py-0 text-[10px]">
                <BarChart3 className="size-2.5" aria-hidden="true" />
                Sample
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2.5 p-3.5 pt-3">
              <Progress value={88} label="Milestones completed" tone="success" />
              <Progress value={50} label="Signalscope" />
            </CardContent>
          </Card>
        </div>
      </div>

      <figcaption className="text-fg-subtle mt-3 flex flex-wrap items-center gap-2 text-[11px]">
        <Sparkles className="text-accent size-3" aria-hidden="true" />
        <span>Interface preview — sample data. Not real user activity.</span>
        <Link href="/features" className="text-accent underline-offset-4 hover:underline">
          See what is actually built
        </Link>
      </figcaption>
    </figure>
  );
}
