import type { Metadata } from "next";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  FileText,
  FolderKanban,
  GitBranch,
  Globe,
  Info,
  KeyRound,
  ListChecks,
  Lock,
  Paperclip,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Eyebrow, SectionHeading } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Projects, evidence, GitHub import, skills, milestones, resume builder, public portfolios and privacy-conscious analytics — and exactly which parts need configuration.",
  alternates: { canonical: "/features" },
  openGraph: {
    title: "Prooffolio features",
    description:
      "What Prooffolio actually does, what it deliberately does not do, and what needs your own credentials.",
    url: "/features",
  },
};

const SECTIONS = [
  {
    id: "projects",
    icon: FolderKanban,
    title: "Projects",
    summary:
      "Write a project up as a case study, not a caption. The fields follow the way engineering work is actually reviewed.",
    capabilities: [
      "Name, one-line summary, category and status (planning, in progress, completed, archived)",
      "Start and completion dates, live demo URL, repository URL, project image",
      "Challenges, solutions, lessons learned and future improvements",
      "Search, filter by status/visibility/technology, and sort by recency or name",
      "Publish and unpublish each project independently; archive instead of deleting",
      "Slug-based public URLs per project",
    ],
    limits:
      "There is no rich-text editor and no version history for descriptions. Confirmation is required before a project is deleted.",
  },
  {
    id: "evidence",
    icon: Paperclip,
    title: "Project evidence",
    summary:
      "The core of Prooffolio: attach the artefact behind the claim, with its own visibility and provenance.",
    capabilities: [
      "Evidence types: screenshot, documentation, test report, release, demo, deployment note and written note",
      "Optional external URL, or a file upload stored in Supabase Storage",
      "File type and 10 MB size validation; SVG uploads are rejected on purpose",
      "Per-record visibility: private, or public only while its project and portfolio are also public",
      "Evidence dates, descriptions and a link back to its project",
      "Everything is labelled as self-submitted; nothing is presented as independently verified",
    ],
    limits:
      "Link targets are not crawled or validated; the app cannot prove that a URL contains what its title claims. Files are served through an access-checked route rather than a public bucket.",
  },
  {
    id: "github",
    icon: GitBranch,
    title: "GitHub import",
    summary:
      "Bring repository metadata in without pretending it is your own writing — or a skill rating.",
    capabilities: [
      "OAuth authorization with a single-use, httpOnly state cookie",
      "List repositories you can access, with search, stars, forks, language and last push",
      "Import a repository as a project draft you then edit and own",
      "Metadata (description, primary language, stars, default branch, topics) is labelled “GitHub-sourced”",
      "Refresh metadata later, or disconnect and delete the stored token",
      "Access tokens encrypted at rest with AES-256-GCM before they reach the database",
    ],
    limits:
      "Requires a GitHub OAuth app and TOKEN_ENCRYPTION_KEY. Without them the app shows a clearly-labelled sample repository catalogue and says it is not a live connection. Importing a repository does not verify authorship of any line of code.",
    requiresConfig: true,
  },
  {
    id: "skills",
    icon: Cpu,
    title: "Skills",
    summary:
      "A catalogue of technologies tied to the projects that use them. No proficiency scores.",
    capabilities: [
      "Add, rename, categorise and remove skills",
      "Associate skills with projects; the project list updates immediately",
      "See how many projects use each skill and open those projects",
      "Record when you last used a technology, if you want to",
      "Choose which skills appear on the public portfolio",
    ],
    limits:
      "There are no self-assigned percentages, star ratings or “expert” labels. The interface shows project associations and evidence instead, because those are the parts a reader can check.",
  },
  {
    id: "milestones",
    icon: ListChecks,
    title: "Milestones and activity",
    summary:
      "Break a project into steps and keep a chronological record of what actually happened.",
    capabilities: [
      "Milestones with status (pending, in progress, completed), due dates and descriptions",
      "Optional link from a milestone to a piece of evidence",
      "Project timelines that show completion order",
      "Activity written from your actions: project created, evidence added, milestone completed, portfolio published",
      "Filter the activity log by project and date range",
    ],
    limits:
      "The activity feed is a log, not an audit trail with immutable signatures. It starts empty for a new account and never backfills or invents events.",
  },
  {
    id: "resume",
    icon: FileText,
    title: "Resume builder",
    summary:
      "One source of truth for your work, exported as a document a recruiter's system can read.",
    capabilities: [
      "Contact details you choose to include, a professional summary, education, experience, certifications and achievements",
      "Select which projects appear and reorder sections",
      "Three templates (classic, modern, compact) with a live preview",
      "Real PDF output generated on the server from your entered content",
      "Single-column, selectable text with no graphics that ATS parsers choke on",
    ],
    limits:
      "Nothing is auto-filled or generated for you, and exporting never publishes your resume. The PDF is only produced on request.",
  },
  {
    id: "portfolio",
    icon: Globe,
    title: "Public portfolio",
    summary:
      "A published page at /u/your-username that only shows what you explicitly made public.",
    capabilities: [
      "Published/unpublished switch, plus per-section toggles for education, experience, certifications, achievements, skills, milestones and GitHub",
      "Featured projects first, then everything else you published",
      "Email visible only when you turn it on; private projects and private evidence never render",
      "SEO title and description, Open Graph metadata and a shareable canonical URL",
      "Authorization checked on the server for every request, and by row-level security in Postgres",
    ],
    limits:
      "Unpublishing makes the page unreachable rather than deleting it. Public pages are intentionally not cached: a privacy change takes effect on the next request.",
  },
  {
    id: "analytics",
    icon: BarChart3,
    title: "Portfolio analytics",
    summary: "Small numbers you can trust, collected with as little data as possible.",
    capabilities: [
      "Portfolio visits and per-project visits",
      "Unique-visitor estimate using a rotating salted hash, not a cookie or an IP address",
      "Referrer hostnames when the browser sends them, and “Direct” otherwise",
      "Daily trend, most-viewed projects and top referrers",
      "Configurable retention window, with a documented purge function",
    ],
    limits:
      "In a Supabase deployment, events are written by a server route using the service-role key; without that key, views are not recorded and the UI says so. There is no third-party analytics script, no fingerprinting and no cross-site tracking.",
    requiresConfig: true,
  },
] as const;

const CONFIG = [
  {
    name: "Persistent accounts and data",
    env: "NEXT_PUBLIC_SUPABASE_URL · NEXT_PUBLIC_SUPABASE_ANON_KEY",
    note: "Without both values the app runs in demo mode: every screen works, but data is in memory and resets on restart.",
  },
  {
    name: "Live GitHub connection",
    env: "GITHUB_CLIENT_ID · GITHUB_CLIENT_SECRET",
    note: "Registers an OAuth app and enables repository listing, import, refresh and disconnect.",
  },
  {
    name: "Encrypted GitHub tokens",
    env: "TOKEN_ENCRYPTION_KEY",
    note: "32 bytes. Required before any GitHub token can be stored. Tokens are never sent to the browser.",
  },
  {
    name: "Analytics writes",
    env: "SUPABASE_SERVICE_ROLE_KEY",
    note: "Server-only. Used by the analytics route after it confirms a portfolio is published; never exposed to client code.",
  },
  {
    name: "Signed sessions",
    env: "AUTH_SECRET",
    note: "Signs the local session cookie used in demo mode and is required in production.",
  },
] as const;

export default function FeaturesPage() {
  return (
    <>
      <section
        className="border-border relative overflow-hidden border-b"
        aria-labelledby="features-title"
      >
        <div
          className="grid-backdrop pointer-events-none absolute inset-0 opacity-50"
          aria-hidden="true"
        />
        <div className="container-page relative py-14 sm:py-20">
          <div className="max-w-3xl space-y-5">
            <Eyebrow>
              <Sparkles className="text-accent size-3" aria-hidden="true" />
              Feature breakdown
            </Eyebrow>
            <h1
              id="features-title"
              className="text-fg text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-[2.9rem]"
            >
              Everything is connected to the work.
            </h1>
            <p className="text-fg-muted max-w-2xl text-base leading-relaxed">
              Prooffolio is one system: projects, the evidence behind them, the skills they
              exercise, the milestones that show progress, and the resume and public page built from
              the same records. Here is exactly what that means in practice — including the parts
              that need your own credentials.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <ButtonLink href="/signup" size="md">
                Build Your Portfolio
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/explore" variant="secondary" size="md">
                Explore Developers
              </ButtonLink>
            </div>
          </div>

          <nav aria-label="On this page" className="mt-9">
            <ul className="flex flex-wrap gap-2">
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#limitations"
                  className="border-warning/30 bg-warning-soft text-warning hover:border-warning/60 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors"
                >
                  Limitations
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </section>

      <div className="container-page grid gap-8 py-14 sm:py-16 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-3">
            <p className="text-fg-subtle text-[11px] font-semibold tracking-wider uppercase">
              Sections
            </p>
            <ul className="border-border space-y-1 border-l">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                return (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="text-fg-muted hover:border-accent hover:text-fg -ml-px flex items-center gap-2 border-l border-transparent py-1.5 pl-3 text-sm transition-colors"
                    >
                      <Icon className="text-fg-subtle size-3.5" aria-hidden="true" />
                      {section.title}
                    </a>
                  </li>
                );
              })}
              <li>
                <a
                  href="#limitations"
                  className="text-fg-muted hover:border-warning hover:text-fg -ml-px flex items-center gap-2 border-l border-transparent py-1.5 pl-3 text-sm transition-colors"
                >
                  <Info className="text-fg-subtle size-3.5" aria-hidden="true" />
                  Configuration
                </a>
              </li>
            </ul>
            <div className="border-border bg-surface rounded-lg border p-3">
              <p className="text-fg-subtle text-[11px] leading-relaxed">
                Prefer to read the code? The repository lists every route and migration.
              </p>
              <a
                href="https://github.com/lamansami7/prooffolio"
                target="_blank"
                rel="noreferrer noopener"
                className="text-accent mt-2 inline-flex items-center gap-1 text-xs underline-offset-4 hover:underline"
              >
                <GitBranch className="size-3" aria-hidden="true" />
                Open on GitHub
              </a>
            </div>
          </div>
        </aside>

        <div className="space-y-6">
          {SECTIONS.map((section, index) => {
            const Icon = section.icon;
            const isConfig = "requiresConfig" in section && section.requiresConfig === true;
            return (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <Card>
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="border-border bg-canvas text-accent flex size-10 shrink-0 items-center justify-center rounded-lg border">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="space-y-1">
                          <h2 className="text-fg text-lg font-semibold tracking-tight">
                            <span className="text-fg-subtle mr-2 font-mono text-xs">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            {section.title}
                          </h2>
                          <p className="text-fg-muted max-w-2xl text-sm leading-relaxed">
                            {section.summary}
                          </p>
                        </div>
                      </div>
                      {isConfig ? (
                        <Badge variant="warning">
                          <KeyRound className="size-3" aria-hidden="true" />
                          Needs configuration
                        </Badge>
                      ) : (
                        <Badge variant="success">
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          Available now
                        </Badge>
                      )}
                    </div>

                    <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
                      <ul className="space-y-2">
                        {section.capabilities.map((capability) => (
                          <li
                            key={capability}
                            className="text-fg-muted flex items-start gap-2 text-sm"
                          >
                            <CheckCircle2
                              className="text-success mt-0.5 size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="leading-relaxed">{capability}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="border-border bg-canvas rounded-lg border p-3.5">
                        <p className="text-fg-subtle flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase">
                          <XCircle className="size-3" aria-hidden="true" />
                          What it does not do
                        </p>
                        <p className="text-fg-muted mt-1.5 text-xs leading-relaxed">
                          {section.limits}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </section>
            );
          })}

          <section id="limitations" className="scroll-mt-24 space-y-4">
            <SectionHeading
              eyebrow="Honest limitations"
              title="What still needs your configuration"
              description="Prooffolio is built to run in two modes. Without credentials it is fully usable with clearly-labelled demo data; with credentials it stores real data in your own Supabase project. Neither mode is hidden from you."
            />

            <Alert tone="warning" title="Live integrations are not pre-connected">
              A fresh clone has no Supabase project and no GitHub OAuth app. Until you add them, the
              app runs in demo mode and the interface says so. Nothing in this build pretends a
              GitHub connection or a payment integration is active when it is not.
            </Alert>

            <ul className="grid gap-3 sm:grid-cols-2">
              {CONFIG.map((item) => (
                <li key={item.name} className="border-border bg-surface rounded-xl border p-4">
                  <p className="text-fg flex items-center gap-1.5 text-sm font-medium">
                    <Lock className="text-fg-subtle size-3.5" aria-hidden="true" />
                    {item.name}
                  </p>
                  <code className="border-border bg-canvas text-fg-muted mt-2 block rounded border px-2 py-1 font-mono text-[11px] break-words">
                    {item.env}
                  </code>
                  <p className="text-fg-subtle mt-2 text-xs leading-relaxed">{item.note}</p>
                </li>
              ))}
            </ul>

            <div className="border-border bg-canvas-elevated/60 rounded-xl border p-5">
              <h3 className="text-fg text-sm font-semibold">Also deliberately out of scope</h3>
              <ul className="text-fg-muted mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                {[
                  "Payments, subscriptions and invoices",
                  "Team accounts and shared workspaces",
                  "Email notifications and digests",
                  "A rich-text or Markdown editor for descriptions",
                  "Automatic screenshot capture of deployed apps",
                  "Claiming that imported code proves authorship",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      className="bg-fg-subtle mt-2 size-1 shrink-0 rounded-full"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-fg-subtle mt-3 text-xs leading-relaxed">
                The{" "}
                <Link href="/pricing" className="text-accent underline-offset-4 hover:underline">
                  pricing page
                </Link>{" "}
                explains why a “Pro” tier is shown as planned rather than sold.
              </p>
            </div>
          </section>

          <section
            className="border-border bg-surface rounded-2xl border p-6 sm:p-8"
            aria-label="Get started"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl space-y-1.5">
                <h2 className="text-fg text-xl font-semibold tracking-tight">
                  See it with your own projects.
                </h2>
                <p className="text-fg-muted text-sm leading-relaxed">
                  Create an account, add one project and attach one piece of evidence. That is
                  enough to understand the product.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ButtonLink href="/signup" size="md">
                  Build Your Portfolio
                  <ArrowRight className="size-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="/explore" variant="secondary" size="md">
                  Explore Developers
                </ButtonLink>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
