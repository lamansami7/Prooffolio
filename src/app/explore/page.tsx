import { Compass, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EXPLORE_CATEGORIES, ExploreControls } from "@/components/explore/explore-controls";
import { TechPills } from "@/components/projects/tech-pills";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Eyebrow } from "@/components/ui/section";
import type { PublicPortfolioCard } from "@/lib/types";
import { formatRelativeTime, pluralize, safeExternalUrl, unique } from "@/lib/utils";
import { getDataStore } from "@/services/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore developer portfolios",
  description:
    "Browse published developer portfolios. Search by name, technology or project, and only see what each owner has chosen to make public.",
  alternates: { canonical: "/explore" },
};

type SearchParams = {
  q?: string | string[];
  technology?: string | string[];
  category?: string | string[];
};

function readParam(value: string | string[] | undefined, max: number): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

/**
 * Explore directory.
 *
 * Results come exclusively from `searchPublicPortfolios`, which only returns
 * portfolios with `is_published = true` and the projects those owners marked
 * public. There is no seeded fallback, no fabricated profile and no placeholder
 * activity: an empty result means nothing is published.
 */
export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const q = readParam(params.q, 80);
  const technology = readParam(params.technology, 60);
  const category = readParam(params.category, 40);
  const hasFilters = Boolean(q || technology || category);

  const store = await getDataStore();
  // One unfiltered read supplies the filter facets; the filtered read is only
  // performed when a filter is actually active.
  const allCards = await store.searchPublicPortfolios({ limit: 100 });
  const noPublishedPortfolios = allCards.length === 0;
  const cards = hasFilters
    ? await store.searchPublicPortfolios({ q, technology, category })
    : allCards;

  const technologyOptions = unique(allCards.flatMap((card) => card.technologies))
    .sort((a, b) => a.localeCompare(b))
    .slice(0, 40);

  const extraCategories = unique(
    allCards.flatMap((card) => card.featured.map((item) => item.category)),
  ).filter((name) => !(EXPLORE_CATEGORIES as readonly string[]).includes(name));
  const categoryOptions = [
    ...EXPLORE_CATEGORIES,
    ...extraCategories.sort((a, b) => a.localeCompare(b)),
  ];

  // Featured work is only surfaced on the unfiltered directory so it never
  // dilutes an active search.
  const featuredWork = hasFilters
    ? []
    : allCards
        .flatMap((card) => card.featured.map((project) => ({ ...project, owner: card.profile })))
        .slice(0, 3);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <section className="border-border relative overflow-hidden border-b">
          <div
            className="grid-backdrop pointer-events-none absolute inset-0 opacity-40"
            aria-hidden="true"
          />
          <div
            className="bg-accent/10 pointer-events-none absolute -top-32 left-1/2 h-64 w-[32rem] -translate-x-1/2 rounded-full blur-3xl"
            aria-hidden="true"
          />

          <div className="container-page relative py-12 sm:py-16">
            <div className="max-w-3xl space-y-4">
              <Eyebrow>
                <Compass className="size-3" aria-hidden="true" />
                Directory
              </Eyebrow>
              <h1 className="text-fg text-3xl font-semibold tracking-tight sm:text-4xl">
                Explore portfolios built on evidence
              </h1>
              <p className="text-fg-muted max-w-2xl text-sm leading-relaxed sm:text-base">
                Find developers by the work they can show: the projects they shipped, the tests they
                ran and the notes they kept. Only portfolios their owners have published appear
                here.
              </p>
            </div>

            <div className="mt-8 max-w-4xl">
              <ExploreControls
                q={q}
                technology={technology}
                category={category}
                technologies={technologyOptions}
                categories={categoryOptions}
              />
            </div>
          </div>
        </section>

        {featuredWork.length > 0 ? (
          <section className="container-page pt-10 sm:pt-12" aria-labelledby="featured-heading">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="featured-heading" className="text-fg text-base font-semibold">
                  Featured work
                </h2>
                <p className="text-fg-subtle mt-0.5 text-xs">
                  Published projects that their owners chose to feature.
                </p>
              </div>
            </div>
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {featuredWork.map((project) => (
                <li key={`${project.owner.username}-${project.slug}`}>
                  <Link
                    href={`/u/${project.owner.username}/${project.slug}`}
                    className="group border-border bg-surface hover:border-border-strong flex h-full flex-col rounded-xl border p-4 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-fg-subtle text-[10px] font-medium tracking-[0.14em] uppercase">
                        {project.category}
                      </span>
                      <span className="text-fg-subtle truncate font-mono text-[10px]">
                        @{project.owner.username}
                      </span>
                    </div>
                    <h3 className="text-fg group-hover:text-accent mt-2 text-sm font-semibold transition-colors">
                      {project.name}
                    </h3>
                    <p className="text-fg-muted mt-1 line-clamp-2 text-xs leading-relaxed">
                      {project.short_description}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="container-page py-10 sm:py-12" aria-labelledby="results-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="results-heading" className="text-fg text-base font-semibold">
                Developer portfolios
              </h2>
              <p className="text-fg-subtle mt-0.5 text-xs">
                {hasFilters
                  ? `${pluralize(cards.length, "portfolio")} matching your filters`
                  : `${pluralize(cards.length, "published portfolio")}`}
              </p>
            </div>
            {hasFilters ? (
              <Link
                href="/explore"
                className="border-border text-fg-muted hover:border-border-strong hover:text-fg inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors"
              >
                <Search className="size-3" aria-hidden="true" />
                Clear filters
              </Link>
            ) : null}
          </div>

          {cards.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={<Compass className="size-5" aria-hidden="true" />}
              title={
                noPublishedPortfolios || !hasFilters
                  ? "No portfolios published yet"
                  : "No portfolios match those filters"
              }
              description={
                !noPublishedPortfolios && hasFilters
                  ? "Try a broader technology name, a different category, or clear the filters to see every published portfolio."
                  : "The directory only lists portfolios their owners have chosen to publish. Be the first: build a portfolio, make a project public and publish it."
              }
              action={
                <ButtonLink
                  href={noPublishedPortfolios || !hasFilters ? "/signup" : "/explore"}
                  size="sm"
                >
                  {noPublishedPortfolios || !hasFilters ? "Create your portfolio" : "Clear filters"}
                </ButtonLink>
              }
              secondaryAction={
                !noPublishedPortfolios && hasFilters ? (
                  <ButtonLink href="/signup" variant="secondary" size="sm">
                    Build yours
                  </ButtonLink>
                ) : null
              }
            />
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {cards.map((card) => (
                <li key={card.profile.user_id} className="h-full">
                  <PortfolioSummaryCard card={card} />
                </li>
              ))}
            </ul>
          )}

          <p className="text-fg-subtle mt-8 max-w-3xl text-[11px] leading-relaxed">
            Portfolios are published by their owners. Profiles marked{" "}
            <span className="text-fg-muted font-medium">Demonstration</span> are sample content that
            ships with the application, not real users. Project claims and evidence are supplied by
            the portfolio owner; Prooffolio does not independently verify them.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function PortfolioSummaryCard({ card }: { card: PublicPortfolioCard }) {
  const { profile } = card;

  return (
    <article className="group border-border bg-surface shadow-card hover:border-border-strong flex h-full flex-col rounded-xl border p-5 transition-colors">
      <div className="flex items-start gap-3">
        <Link
          href={`/u/${profile.username}`}
          className="rounded-full"
          aria-label={`Open ${profile.display_name}'s portfolio`}
        >
          <Avatar name={profile.display_name} src={safeExternalUrl(profile.avatar_url)} size="lg" />
        </Link>
        <div className="min-w-0 flex-1">
          <h3 className="text-fg truncate text-sm font-semibold">
            <Link href={`/u/${profile.username}`} className="hover:text-accent">
              {profile.display_name}
            </Link>
          </h3>
          <p className="text-fg-subtle truncate font-mono text-[11px]">@{profile.username}</p>
        </div>
        {profile.is_demo ? (
          <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[9px]">
            Demonstration
          </Badge>
        ) : null}
      </div>

      {card.headline ? (
        <p className="text-fg-muted mt-3 line-clamp-2 text-sm leading-relaxed">{card.headline}</p>
      ) : null}

      {card.technologies.length > 0 ? (
        <TechPills names={card.technologies} limit={6} className="mt-3" />
      ) : null}

      {card.featured.length > 0 ? (
        <ul className="border-border mt-4 space-y-1.5 border-t pt-3">
          {card.featured.map((project) => (
            <li key={project.slug}>
              <Link
                href={`/u/${profile.username}/${project.slug}`}
                className="hover:text-accent flex items-baseline justify-between gap-2 rounded text-xs transition-colors"
              >
                <span className="text-fg truncate font-medium">{project.name}</span>
                <span className="text-fg-subtle shrink-0 text-[10px] tracking-wider uppercase">
                  {project.category}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="border-border text-fg-subtle mt-auto flex items-center justify-between gap-2 border-t pt-3 text-[11px]">
        <span>{pluralize(card.project_count, "public project")}</span>
        <span>Updated {formatRelativeTime(card.updated_at)}</span>
      </div>

      <ButtonLink
        href={`/u/${profile.username}`}
        variant="secondary"
        size="sm"
        className="mt-3 w-full"
      >
        View portfolio
      </ButtonLink>
    </article>
  );
}
