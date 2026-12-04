import { ArrowUpRight, GitBranch, Globe, Mail, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { hostFromUrl, safeExternalUrl } from "@/lib/utils";
import type { PortfolioSettings, Profile } from "@/lib/types";

/**
 * Public portfolio hero.
 *
 * Only fields the owner has explicitly published are rendered here: display
 * name, headline, location, website and — when enabled — contact email. The
 * account email is never used; `settings.contact_email` is a separate,
 * user-provided value.
 */
export function PortfolioHero({
  profile,
  settings,
  projectCount,
  evidenceCount,
  skillCount,
}: {
  profile: Profile;
  settings: PortfolioSettings;
  projectCount: number;
  evidenceCount: number;
  skillCount: number;
}) {
  const websiteHost = hostFromUrl(profile.website_url);
  const websiteUrl = safeExternalUrl(profile.website_url);
  // Prefer the login resolved from the owner's GitHub connection by the public
  // settings view (only present when `show_github` is enabled). Fall back to a
  // website link only when it points at github.com.
  const githubLogin = settings.show_github ? settings.github_login : null;
  const githubUrl = githubLogin
    ? `https://github.com/${encodeURIComponent(githubLogin)}`
    : settings.show_github && websiteHost === "github.com"
      ? websiteUrl
      : null;
  const personalWebsite = websiteHost && websiteHost !== "github.com" ? websiteUrl : null;
  const email = settings.show_email ? settings.contact_email : null;
  const headline = settings.headline ?? profile.headline;

  // Only links the owner attached to the portfolio are shown, each validated as
  // http(s) first. The website and GitHub links above win over duplicates.
  const socialLabels = [
    ["linkedin", "LinkedIn"],
    ["x", "X"],
    ["bluesky", "Bluesky"],
    ["dribbble", "Dribbble"],
    ["blog", "Writing"],
  ] as const;
  const seenLinks = new Set([personalWebsite, githubUrl].filter(Boolean));
  const socialLinks: { label: string; url: string }[] = [];
  for (const [key, label] of socialLabels) {
    const url = safeExternalUrl(settings.social_links?.[key] ?? null);
    if (url && !seenLinks.has(url)) {
      seenLinks.add(url);
      socialLinks.push({ label, url });
    }
  }
  for (const link of settings.social_links?.custom ?? []) {
    const url = safeExternalUrl(link.url);
    if (url && !seenLinks.has(url)) {
      seenLinks.add(url);
      socialLinks.push({ label: link.label, url });
    }
  }

  const metrics = [
    { label: "Public projects", value: projectCount },
    { label: "Evidence records", value: evidenceCount },
    { label: "Skills", value: skillCount },
  ].filter((metric) => metric.value > 0);

  return (
    <section className="border-border relative overflow-hidden border-b">
      <div
        className="grid-backdrop pointer-events-none absolute inset-0 opacity-50"
        aria-hidden="true"
      />
      <div
        className="bg-accent/10 pointer-events-none absolute -top-32 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full blur-3xl"
        aria-hidden="true"
      />

      <div className="container-page relative py-14 sm:py-20">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-fg-subtle text-[11px] font-medium tracking-[0.2em] uppercase">
                Developer portfolio
              </span>
              {profile.is_demo ? (
                <Badge variant="warning">
                  <SparkBadge />
                  Demonstration portfolio
                </Badge>
              ) : null}
            </div>

            <div className="flex items-center gap-4">
              <Avatar
                name={profile.display_name}
                src={safeExternalUrl(profile.avatar_url)}
                size="xl"
              />
              <div className="min-w-0">
                <h1 className="text-fg text-3xl font-semibold tracking-tight sm:text-4xl">
                  {profile.display_name}
                </h1>
                <p className="text-fg-subtle mt-1 font-mono text-xs">@{profile.username}</p>
              </div>
            </div>

            {headline ? (
              <p className="text-fg-muted max-w-2xl text-base leading-relaxed sm:text-lg">
                {headline}
              </p>
            ) : null}

            <ul className="text-fg-muted flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              {profile.location ? (
                <li className="inline-flex items-center gap-1.5">
                  <MapPin className="text-fg-subtle size-3.5" aria-hidden="true" />
                  {profile.location}
                </li>
              ) : null}
              {personalWebsite ? (
                <li>
                  <a
                    href={personalWebsite}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="hover:text-fg inline-flex items-center gap-1.5 rounded transition-colors"
                  >
                    <Globe className="text-fg-subtle size-3.5" aria-hidden="true" />
                    {websiteHost}
                    <ArrowUpRight className="text-fg-subtle size-3" aria-hidden="true" />
                  </a>
                </li>
              ) : null}
              {githubUrl ? (
                <li>
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="hover:text-fg inline-flex items-center gap-1.5 rounded transition-colors"
                  >
                    <GitBranch className="text-fg-subtle size-3.5" aria-hidden="true" />
                    GitHub
                    <ArrowUpRight className="text-fg-subtle size-3" aria-hidden="true" />
                  </a>
                </li>
              ) : null}
              {email ? (
                <li>
                  <a
                    href={`mailto:${email}`}
                    className="hover:text-fg inline-flex items-center gap-1.5 rounded transition-colors"
                  >
                    <Mail className="text-fg-subtle size-3.5" aria-hidden="true" />
                    {email}
                  </a>
                </li>
              ) : null}
            </ul>

            {socialLinks.length > 0 ? (
              <ul className="text-fg-subtle flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                {socialLinks.map((link) => (
                  <li key={`${link.label}-${link.url}`}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="hover:text-fg inline-flex items-center gap-1 rounded transition-colors"
                    >
                      {link.label}
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {metrics.length > 0 ? (
            <dl className="border-border bg-border grid shrink-0 grid-cols-3 gap-px overflow-hidden rounded-xl border">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="bg-surface flex flex-col-reverse px-4 py-3 text-center sm:px-5"
                >
                  <dt className="text-fg-subtle mt-0.5 text-[10px] tracking-wider uppercase">
                    {metric.label}
                  </dt>
                  <dd className="text-fg font-mono text-xl font-semibold tabular-nums">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** Small inline dot used as a non-colour cue next to the demo badge text. */
function SparkBadge() {
  return <span className="bg-warning size-1.5 rounded-full" aria-hidden="true" />;
}
