import { FolderKanban, Plus, Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProjectCard } from "@/components/projects/project-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FlashMessage } from "@/components/ui/flash";
import { Input, Select } from "@/components/ui/field";
import { LinkTabs } from "@/components/ui/link-tabs";
import { PageHeader } from "@/components/ui/page-header";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { pluralize } from "@/lib/utils";
import type { ProjectStatus } from "@/lib/types";
import type { ProjectFilter } from "@/services/store/types";
import { getDataStore } from "@/services/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Projects" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const STATUS_VALUES: ProjectStatus[] = ["planning", "in_progress", "completed", "archived"];

function normaliseStatus(value: string | undefined): ProjectStatus | "all" {
  return STATUS_VALUES.includes(value as ProjectStatus) ? (value as ProjectStatus) : "all";
}

const SORT_VALUES = ["updated", "recent", "name", "status", "completion"] as const;
type SortValue = (typeof SORT_VALUES)[number];

function normaliseSort(value: string | undefined): SortValue {
  return SORT_VALUES.includes(value as SortValue) ? (value as SortValue) : "updated";
}

function buildHref(
  base: { q?: string; status?: string; sort?: string; technology?: string },
  overrides: Partial<typeof base>,
): string {
  const params = new URLSearchParams();
  const merged = { ...base, ...overrides };
  for (const [key, value] of Object.entries(merged)) {
    if (value && value.length > 0) params.set(key, value);
  }
  const query = params.toString();
  return `/dashboard/projects${query ? `?${query}` : ""}`;
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  await ensureProfile(user);
  const store = await getDataStore();

  const q = first(params.q)?.trim() ?? "";
  const status = normaliseStatus(first(params.status));
  const sort = normaliseSort(first(params.sort));
  const technology = first(params.technology)?.trim() ?? "";
  const flash = first(params.flash);

  const filter: ProjectFilter = {
    status,
    sort,
    includeArchived: false,
    ...(q ? { search: q } : {}),
    ...(technology ? { technology } : {}),
  };

  const [projects, allProjects] = await Promise.all([
    store.listProjects(user.id, filter),
    store.listProjects(user.id, { status: "all", includeArchived: true, sort: "updated" }),
  ]);

  const categories = Array.from(new Set(allProjects.map((project) => project.category))).sort();
  const technologies = Array.from(
    new Set(allProjects.flatMap((project) => project.technology_names)),
  ).sort((a, b) => a.localeCompare(b));

  const hasFilters = Boolean(q || technology || status !== "all");
  const base = { q, status: status === "all" ? "" : status, sort, technology };

  return (
    <>
      <FlashMessage code={flash} />

      <PageHeader
        title="Projects"
        description="Each project holds its own evidence, milestones and technology links. Only projects you publish appear on your public portfolio."
        actions={
          <>
            <ButtonLink href="/dashboard/projects/new?tab=import" variant="secondary" size="sm">
              Import from GitHub
            </ButtonLink>
            <ButtonLink href="/dashboard/projects/new" size="sm">
              <Plus className="size-3.5" aria-hidden="true" />
              New project
            </ButtonLink>
          </>
        }
      >
        <LinkTabs
          ariaLabel="Project status"
          current={buildHref(base, {})}
          items={[
            {
              label: "All",
              href: buildHref(base, { status: "" }),
              count: allProjects.filter((p) => p.status !== "archived").length,
            },
            { label: "Planning", href: buildHref(base, { status: "planning" }) },
            { label: "In progress", href: buildHref(base, { status: "in_progress" }) },
            { label: "Completed", href: buildHref(base, { status: "completed" }) },
            { label: "Archived", href: buildHref(base, { status: "archived" }) },
          ]}
        />
      </PageHeader>

      <form
        method="get"
        action="/dashboard/projects"
        className="border-border bg-surface shadow-card grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_10rem_10rem_10rem_auto]"
        role="search"
        aria-label="Filter projects"
      >
        <div className="relative">
          <label htmlFor="project-search" className="sr-only">
            Search projects
          </label>
          <Search
            className="text-fg-subtle pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            id="project-search"
            name="q"
            defaultValue={q}
            placeholder="Search name, summary or description"
            className="pl-8"
          />
        </div>

        <div>
          <label htmlFor="project-status-filter" className="sr-only">
            Status
          </label>
          <Select id="project-status-filter" name="status" defaultValue={status}>
            <option value="all">All statuses</option>
            <option value="planning">Planning</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </Select>
        </div>

        <div>
          <label htmlFor="project-sort" className="sr-only">
            Sort by
          </label>
          <Select id="project-sort" name="sort" defaultValue={sort}>
            <option value="updated">Recently updated</option>
            <option value="recent">Newest first</option>
            <option value="name">Name (A–Z)</option>
            <option value="status">Status</option>
            <option value="completion">Completion date</option>
          </Select>
        </div>

        <div>
          <label htmlFor="project-technology-filter" className="sr-only">
            Technology
          </label>
          <Select
            id="project-technology-filter"
            name="technology"
            defaultValue={technology}
            disabled={technologies.length === 0}
          >
            <option value="">Any technology</option>
            {technologies.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="bg-accent-strong hover:bg-accent-strong/90 inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-white transition-colors"
          >
            Apply
          </button>
          {hasFilters ? (
            <Link
              href="/dashboard/projects"
              className="text-fg-muted hover:text-fg inline-flex h-10 items-center gap-1 rounded-lg px-2 text-xs transition-colors"
            >
              <X className="size-3" aria-hidden="true" />
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {technology ? (
        <div className="text-fg-muted flex flex-wrap items-center gap-2 text-xs">
          <span>Filtered by technology:</span>
          <Link
            href={buildHref(base, { technology: "" })}
            className="border-border-accent/50 bg-accent-soft text-accent hover:border-accent inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px]"
          >
            {technology}
            <X className="size-3" aria-hidden="true" />
            <span className="sr-only">Remove technology filter</span>
          </Link>
          {technologies.length > 1 ? (
            <span className="text-fg-subtle">
              · {pluralize(technologies.length, "technology", "technologies")} in use
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="text-fg-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
        <p aria-live="polite">
          {projects.length === 0
            ? "No projects match these filters."
            : `${pluralize(projects.length, "project")}${q ? ` matching “${q}”` : ""}${technology ? ` using ${technology}` : ""}`}
        </p>
        {categories.length > 0 ? (
          <p>
            Categories in use: <span className="text-fg-muted">{categories.join(", ")}</span>
          </p>
        ) : null}
      </div>

      {allProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-5" aria-hidden="true" />}
          title="No projects yet"
          description="Create a project to hold your summary, the story behind it, its evidence and its milestones. You can also import a repository you already have on GitHub."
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
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<Search className="size-5" aria-hidden="true" />}
          title="No projects match those filters"
          description="Try a broader search, a different status, or clear the filters to see everything again."
          action={
            <ButtonLink href="/dashboard/projects" size="sm" variant="secondary">
              Clear filters
            </ButtonLink>
          }
        />
      ) : (
        <ul className="grid list-none gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <li key={project.id} className="min-w-0">
              <ProjectCard
                project={project}
                href={`/dashboard/projects/${project.id}`}
                footer={
                  <Link
                    href={`/dashboard/projects/${project.id}/edit`}
                    className="text-fg-muted hover:text-fg ml-auto inline-flex items-center gap-1 rounded px-1 text-[11px] transition-colors"
                  >
                    Edit
                  </Link>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
