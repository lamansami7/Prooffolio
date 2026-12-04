import type { Metadata } from "next";
import Link from "next/link";
import { Activity, CalendarRange } from "lucide-react";
import { ActivityFeed } from "@/components/activity/activity-feed";
import { MilestoneBoard } from "@/components/milestones/milestone-board";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/field";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "Milestones" };
export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90] as const;

/** Kept outside the component so the render path stays pure. */
function activityCutoff(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export default async function MilestonesPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string; range?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const { store } = await ensureProfile(user);

  const [projects, milestones, evidence] = await Promise.all([
    store.listProjects(user.id, { includeArchived: true, sort: "updated" }),
    store.listMilestones(user.id),
    store.listEvidence(user.id, {}),
  ]);

  const requestedProject =
    params.project && projects.some((project) => project.id === params.project)
      ? params.project
      : undefined;
  const range = RANGES.includes(Number(params.range) as (typeof RANGES)[number])
    ? Number(params.range)
    : 30;
  const since = activityCutoff(range);

  const activity = await store.listActivity(user.id, {
    projectId: requestedProject,
    since,
    limit: 80,
  });

  const completed = milestones.filter((milestone) => milestone.status === "completed").length;

  return (
    <>
      <PageHeader
        title="Milestones"
        description="A project timeline built from real steps. Marking a milestone complete records the date and adds it to your activity feed."
      />

      {isDemoMode ? (
        <Alert tone="warning" title="Demo workspace">
          These milestones belong to the sample data that ships with the app. Anything you add is
          stored in memory and resets when the server restarts.
        </Alert>
      ) : null}

      <MilestoneBoard milestones={milestones} projects={projects} evidence={evidence} />

      <section aria-labelledby="activity-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="activity-heading" className="text-fg text-base font-semibold">
              Activity feed
            </h2>
            <p className="text-fg-muted text-sm">
              Every entry is an event this app recorded — project changes, evidence, milestones and
              connections. Nothing is generated for display.
            </p>
          </div>
          <p className="text-fg-subtle inline-flex items-center gap-1.5 text-xs">
            <Activity className="size-3.5" aria-hidden="true" />
            {pluralize(activity.length, "event")} in the last {range} days
          </p>
        </div>

        <Card>
          <CardHeader className="flex-row flex-wrap items-end justify-between gap-3">
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <CalendarRange className="text-fg-subtle size-3.5" aria-hidden="true" />
              Filter
            </CardTitle>
            <form
              method="get"
              action="/dashboard/milestones"
              className="flex flex-wrap items-end gap-2"
            >
              <div className="min-w-40">
                <label htmlFor="activity-project" className="text-fg-subtle mb-1 block text-[11px]">
                  Project
                </label>
                <Select
                  id="activity-project"
                  name="project"
                  defaultValue={requestedProject ?? ""}
                  className="h-9 text-xs"
                >
                  <option value="">All projects</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="min-w-28">
                <label htmlFor="activity-range" className="text-fg-subtle mb-1 block text-[11px]">
                  Last
                </label>
                <Select
                  id="activity-range"
                  name="range"
                  defaultValue={String(range)}
                  className="h-9 text-xs"
                >
                  {RANGES.map((value) => (
                    <option key={value} value={value}>
                      {value} days
                    </option>
                  ))}
                </Select>
              </div>
              <Button type="submit" variant="secondary" size="sm">
                Apply
              </Button>
              {requestedProject || params.range ? (
                <Link
                  href="/dashboard/milestones"
                  className="text-fg-muted hover:text-fg pb-2 text-xs underline-offset-4 hover:underline"
                >
                  Reset
                </Link>
              ) : null}
            </form>
          </CardHeader>
          <CardContent className="pt-4">
            <ActivityFeed
              events={activity}
              emptyMessage="No events match this filter. Activity appears here only after something is actually created or changed."
            />
          </CardContent>
        </Card>

        <p className="text-fg-subtle text-[11px] leading-relaxed">
          {completed} of {pluralize(milestones.length, "milestone")} completed. Completing a
          milestone also appears on your public portfolio when the project is public and milestones
          are enabled in settings.
        </p>
      </section>
    </>
  );
}
