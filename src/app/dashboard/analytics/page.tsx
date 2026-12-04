import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Eye, FolderKanban, MousePointerClick, Users } from "lucide-react";
import { AnalyticsChart } from "@/components/analytics/analytics-chart";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkTabs } from "@/components/ui/link-tabs";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";
import { formatDate, percentage, pluralize, truncate } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90] as const;

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const params = await searchParams;
  const requested = Number(params.range);
  const range = RANGES.includes(requested as (typeof RANGES)[number]) ? requested : 30;

  const user = await requireUser();
  const { profile, store } = await ensureProfile(user);
  const [analytics, settings] = await Promise.all([
    store.getAnalytics(user.id, range),
    store.getPortfolioSettings(user.id),
  ]);

  const totalViews = analytics.portfolioViews + analytics.projectViews;
  const hasData = totalViews > 0;
  const topReferrer = analytics.referrers[0];
  const maxProjectViews = analytics.topProjects[0]?.views ?? 0;
  const publicPath = `/u/${profile.username}`;

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Views recorded by this app for your public portfolio and project pages. No cookies, no stored IP addresses, and no invented numbers."
        actions={
          settings.is_published ? (
            <ButtonLink href={publicPath} variant="secondary" size="sm">
              <Eye className="size-3.5" aria-hidden="true" />
              Open public page
            </ButtonLink>
          ) : (
            <ButtonLink href="/dashboard/settings" size="sm">
              Publish your portfolio
            </ButtonLink>
          )
        }
      >
        <LinkTabs
          ariaLabel="Analytics range"
          current={`/dashboard/analytics?range=${range}`}
          items={RANGES.map((value) => ({
            label: `Last ${value} days`,
            href: `/dashboard/analytics?range=${value}`,
          }))}
        />
      </PageHeader>

      {isDemoMode ? (
        <Alert tone="warning" title="Demo workspace">
          Analytics starts empty here. Numbers appear only after real requests reach this server, so
          you can verify the pipeline by opening your own public portfolio page.
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Portfolio views"
          value={analytics.portfolioViews}
          hint={`Last ${range} days`}
          icon={Eye}
          tone="accent"
        />
        <StatCard
          label="Project views"
          value={analytics.projectViews}
          hint={
            analytics.topProjects.length === 0
              ? "No project page views yet"
              : `Across ${pluralize(analytics.topProjects.length, "project")} with views`
          }
          icon={FolderKanban}
        />
        <StatCard
          label="Unique visitors"
          value={analytics.uniqueVisitors}
          hint="Distinct rotating daily hashes — an estimate, not a headcount"
          icon={Users}
          tone="success"
        />
        <StatCard
          label="Top referral source"
          value={topReferrer ? truncate(topReferrer.host, 18) : "—"}
          hint={
            topReferrer
              ? `${topReferrer.host} · ${pluralize(topReferrer.views, "view")}`
              : "No referral data in this range"
          }
          icon={MousePointerClick}
        />
      </div>

      {hasData ? (
        <>
          <AnalyticsChart daily={analytics.daily} />

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-1.5">
                  <BarChart3 className="text-fg-subtle size-4" aria-hidden="true" />
                  Most-viewed projects
                </CardTitle>
                <span className="text-fg-subtle text-[11px]">Last {range} days</span>
              </CardHeader>
              <CardContent className="pt-4">
                {analytics.topProjects.length === 0 ? (
                  <p className="text-fg-muted text-sm">
                    No project page views in this range. Only public project pages are tracked.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <caption className="sr-only">
                      Project page views in the last {range} days
                    </caption>
                    <thead>
                      <tr className="border-border text-fg-subtle border-b text-left text-[11px] tracking-wider uppercase">
                        <th scope="col" className="pb-2 font-medium">
                          Project
                        </th>
                        <th scope="col" className="pb-2 text-right font-medium">
                          Views
                        </th>
                        <th
                          scope="col"
                          className="hidden pb-2 text-right font-medium sm:table-cell"
                        >
                          Share
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {analytics.topProjects.map((project) => (
                        <tr key={project.project_id}>
                          <td className="py-2 pr-3">
                            <Link
                              href={`/dashboard/projects/${project.project_id}`}
                              className="text-fg-muted hover:text-fg transition-colors"
                            >
                              {project.name}
                            </Link>
                          </td>
                          <td className="text-fg py-2 text-right font-mono tabular-nums">
                            {project.views}
                          </td>
                          <td className="hidden py-2 text-right sm:table-cell">
                            <span className="inline-flex items-center gap-2">
                              <span className="bg-surface-hover h-1 w-16 overflow-hidden rounded-full">
                                <span
                                  className="bg-accent block h-full rounded-full"
                                  style={{
                                    width: `${percentage(project.views, Math.max(1, maxProjectViews))}%`,
                                  }}
                                />
                              </span>
                              <span className="text-fg-subtle w-8 font-mono text-[11px]">
                                {percentage(project.views, Math.max(1, analytics.projectViews))}%
                              </span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Referral sources</CardTitle>
                <span className="text-fg-subtle text-[11px]">Last {range} days</span>
              </CardHeader>
              <CardContent className="pt-4">
                {analytics.referrers.length === 0 ? (
                  <p className="text-fg-muted text-sm">
                    No referral hostnames were sent with these requests. “Direct” covers visits
                    where the browser sent no referrer.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {analytics.referrers.map((referrer) => (
                      <li
                        key={referrer.host}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-fg-muted truncate font-mono text-xs">
                          {referrer.host}
                        </span>
                        <span className="text-fg shrink-0 font-mono text-xs tabular-nums">
                          {referrer.views}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-fg-subtle mt-4 text-[11px] leading-relaxed">
                  Only the hostname is stored — never the full referring URL, query string or any
                  visitor identifier.
                </p>
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <EmptyState
          icon={<BarChart3 className="size-5" aria-hidden="true" />}
          title="No views recorded in this range"
          description={
            settings.is_published
              ? "Numbers appear only after a real visitor opens your public portfolio or a public project page. Nothing is seeded or estimated."
              : "Your portfolio is not published, so there is nothing public to view yet. Publish it and share the link — views will appear here as they happen."
          }
          action={
            settings.is_published ? (
              <ButtonLink href={publicPath} variant="secondary" size="sm">
                Open your public portfolio
              </ButtonLink>
            ) : (
              <ButtonLink href="/dashboard/settings" size="sm">
                Go to portfolio settings
              </ButtonLink>
            )
          }
          secondaryAction={
            settings.is_published ? (
              <ButtonLink href="/dashboard/settings" variant="ghost" size="sm">
                Change what is public
              </ButtonLink>
            ) : null
          }
        />
      )}

      <section aria-labelledby="metrics-heading" className="space-y-3">
        <h2 id="metrics-heading" className="text-fg text-base font-semibold">
          What each metric means
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            {
              term: "Portfolio views",
              detail:
                "Times your public portfolio page was opened. One request per page load; the tracker deduplicates within a browser tab session.",
            },
            {
              term: "Project views",
              detail:
                "Views of individual public project pages. Private projects and private evidence are never tracked this way.",
            },
            {
              term: "Unique visitors",
              detail:
                "Distinct visitors estimated from a salted hash that rotates daily. It cannot be traced back to a person and does not survive the retention window.",
            },
            {
              term: "Referral source",
              detail:
                "The hostname of the page that linked to you. Browsers often omit it, which is reported as Direct rather than guessed.",
            },
          ].map((item) => (
            <div
              key={item.term}
              className="border-border bg-surface shadow-card rounded-lg border p-3.5"
            >
              <dt className="text-fg text-sm font-medium">{item.term}</dt>
              <dd className="text-fg-muted mt-1 text-xs leading-relaxed">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Alert tone="info" title="Privacy and retention">
        <ul className="list-disc space-y-1 pl-4">
          <li>No cookies are set for analytics and no IP address is stored.</li>
          <li>
            Visitor uniqueness uses a salted hash computed on the server and rotated daily; it is
            discarded after {analytics.retentionDays} days.
          </li>
          <li>
            A retention function deletes raw events older than {analytics.retentionDays} days once
            its schedule is enabled during deployment (see docs/DEPLOYMENT.md). Until then nothing
            is deleted automatically.
          </li>
          <li>
            Counts are indicative: browsers with script blocking or strict privacy settings are not
            counted.
          </li>
          {analytics.firstRecordedAt ? (
            <li>Earliest event still retained: {formatDate(analytics.firstRecordedAt)}.</li>
          ) : null}
        </ul>
      </Alert>
    </>
  );
}
