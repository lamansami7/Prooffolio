import { Filter, Paperclip, Plus, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EVIDENCE_TYPES } from "@/components/evidence/evidence-type";
import { EvidenceForm } from "@/components/evidence/evidence-form";
import { EvidenceList } from "@/components/evidence/evidence-list";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FlashMessage } from "@/components/ui/flash";
import { Input, Select } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { pluralize } from "@/lib/utils";
import type { EvidenceType, Visibility } from "@/lib/types";
import type { EvidenceFilter } from "@/services/store/types";
import { getDataStore } from "@/services/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Evidence" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const EVIDENCE_TYPE_VALUES = EVIDENCE_TYPES.map((type) => type.value);

export default async function EvidencePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  await ensureProfile(user);
  const store = await getDataStore();

  const projectId = first(params.project)?.trim() ?? "";
  const typeParam = first(params.type)?.trim() ?? "";
  const visibilityParam = first(params.visibility)?.trim() ?? "";
  const q = first(params.q)?.trim() ?? "";
  const flash = first(params.flash);

  const type = EVIDENCE_TYPE_VALUES.includes(typeParam as EvidenceType)
    ? (typeParam as EvidenceType)
    : undefined;
  const visibility =
    visibilityParam === "public" || visibilityParam === "private"
      ? (visibilityParam as Visibility)
      : undefined;

  const [projects, allEvidence] = await Promise.all([
    store.listProjects(user.id, { status: "all", includeArchived: true, sort: "updated" }),
    store.listEvidence(user.id, {}),
  ]);

  const filter: EvidenceFilter = {
    ...(projectId ? { projectId } : {}),
    ...(type ? { type } : {}),
    ...(visibility ? { visibility } : {}),
    ...(q ? { search: q } : {}),
  };
  const evidence = await store.listEvidence(user.id, filter);

  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const groups = projects
    .map((project) => ({
      project,
      rows: evidence.filter((item) => item.project_id === project.id),
    }))
    .filter((group) => group.rows.length > 0);

  const hasFilters = Boolean(projectId || type || visibility || q);
  const publicCount = allEvidence.filter((item) => item.visibility === "public").length;
  const withFiles = allEvidence.filter((item) => item.file_path).length;

  return (
    <>
      <FlashMessage code={flash} />

      <PageHeader
        title="Evidence"
        description="Evidence is the point of Prooffolio: screenshots, test reports, release links, deployment notes and written records, attached to a specific project."
        actions={
          <ButtonLink href="/dashboard/projects" variant="secondary" size="sm">
            <Paperclip className="size-3.5" aria-hidden="true" />
            Browse projects
          </ButtonLink>
        }
      >
        <div className="text-fg-subtle flex flex-wrap items-center gap-3 text-xs">
          <span>{pluralize(allEvidence.length, "record")}</span>
          <span aria-hidden="true">·</span>
          <span>{publicCount} public</span>
          <span aria-hidden="true">·</span>
          <span>{withFiles} with an attached file</span>
          <span aria-hidden="true">·</span>
          <span>Nothing here is independently verified by Prooffolio.</span>
        </div>
      </PageHeader>

      <Card id="add-evidence" className="scroll-mt-24">
        <CardHeader className="flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Plus className="text-fg-subtle size-4" aria-hidden="true" />
            Add evidence
          </CardTitle>
          {projects.length === 0 ? (
            <span className="text-fg-subtle text-xs">Needs a project first</span>
          ) : null}
        </CardHeader>
        <CardContent className="pt-4">
          <EvidenceForm
            projects={projects.map((project) => ({ id: project.id, name: project.name }))}
          />
        </CardContent>
      </Card>

      <form
        method="get"
        action="/dashboard/evidence"
        className="border-border bg-surface shadow-card grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_11rem_11rem_11rem_auto]"
        role="search"
        aria-label="Filter evidence"
      >
        <div className="relative">
          <label htmlFor="evidence-search" className="sr-only">
            Search evidence
          </label>
          <Filter
            className="text-fg-subtle pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            id="evidence-search"
            name="q"
            defaultValue={q}
            placeholder="Search evidence titles and descriptions"
            className="pl-8"
          />
        </div>

        <div>
          <label htmlFor="evidence-project-filter" className="sr-only">
            Project
          </label>
          <Select id="evidence-project-filter" name="project" defaultValue={projectId}>
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="evidence-type-filter" className="sr-only">
            Evidence type
          </label>
          <Select id="evidence-type-filter" name="type" defaultValue={typeParam}>
            <option value="">All types</option>
            {EVIDENCE_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="evidence-visibility-filter" className="sr-only">
            Visibility
          </label>
          <Select id="evidence-visibility-filter" name="visibility" defaultValue={visibility ?? ""}>
            <option value="">Any visibility</option>
            <option value="private">Private</option>
            <option value="public">Public</option>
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
              href="/dashboard/evidence"
              className="text-fg-muted hover:text-fg inline-flex h-10 items-center gap-1 rounded-lg px-2 text-xs transition-colors"
            >
              <X className="size-3" aria-hidden="true" />
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      <p className="text-fg-subtle text-xs" aria-live="polite">
        {evidence.length === 0
          ? "No evidence matches these filters."
          : `${pluralize(evidence.length, "record")}${q ? ` matching “${q}”` : ""}${type ? ` of type ${EVIDENCE_TYPES.find((item) => item.value === type)?.label}` : ""}${visibility ? ` (${visibility})` : ""}`}
      </p>

      {allEvidence.length === 0 ? (
        <EmptyState
          icon={<Paperclip className="size-5" aria-hidden="true" />}
          title="No evidence recorded yet"
          description="Add a test report, a release link, a screenshot or a note to a project. That is what separates a portfolio from a list of claims."
          action={
            projects.length > 0 ? (
              <ButtonLink href="#add-evidence" size="sm">
                Add your first record
              </ButtonLink>
            ) : (
              <ButtonLink href="/dashboard/projects/new" size="sm">
                Create a project first
              </ButtonLink>
            )
          }
        />
      ) : evidence.length === 0 ? (
        <EmptyState
          icon={<Filter className="size-5" aria-hidden="true" />}
          title="No records match those filters"
          description="Try a different project, type or visibility, or clear the filters."
          action={
            <ButtonLink href="/dashboard/evidence" size="sm" variant="secondary">
              Clear filters
            </ButtonLink>
          }
        />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.project.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-fg text-sm font-semibold">
                  <Link
                    href={`/dashboard/projects/${group.project.id}`}
                    className="hover:text-accent"
                  >
                    {group.project.name}
                  </Link>
                </h2>
                <span className="text-fg-subtle text-xs">
                  {pluralize(group.rows.length, "record")}
                </span>
              </div>
              <EvidenceList evidence={group.rows} projectNames={projectNames} showProject={false} />
            </section>
          ))}
        </div>
      )}

      <p className="text-fg-subtle max-w-3xl text-[11px] leading-relaxed">
        Public evidence is only served when its project is public <em>and</em> your portfolio is
        published. Files are stored privately and streamed through an access-checked route; the
        storage bucket is never public.
      </p>
    </>
  );
}
