import type { Metadata } from "next";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  FileCheck2,
  GitBranch,
  Globe,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Eyebrow, SectionHeading } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "About",
  description:
    "Why Prooffolio exists: a developer portfolio built on evidence, private by default, honest about its limitations and open source under the MIT licence.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Prooffolio",
    description:
      "A portfolio should survive a second look. How Prooffolio is built and what it deliberately refuses to claim.",
    url: "/about",
  },
};

const PRINCIPLES = [
  {
    icon: FileCheck2,
    title: "Evidence over adjectives",
    body: "Every claim has a place to attach the artefact behind it. If there is nothing to attach, the interface shows that honestly instead of filling the gap with a percentage.",
  },
  {
    icon: Lock,
    title: "Private by default",
    body: "New projects are private. New evidence is private. Your portfolio has to be published before anything is reachable, and email addresses stay hidden unless you switch them on.",
  },
  {
    icon: ShieldCheck,
    title: "No fabricated numbers",
    body: "There are no seeded testimonials, invented visitor counts or “10,000 developers” claims. A fresh account correctly shows zero views until somebody actually visits.",
  },
  {
    icon: ClipboardCheck,
    title: "Unfinished is stated",
    body: "Integrations that need credentials are labelled. Planned features are labelled. There is no fake dashboard data to make the product feel busier than it is.",
  },
  {
    icon: Globe,
    title: "Accessible by construction",
    body: "Semantic HTML, visible focus states, labels on every field, non-colour status cues, reduced-motion support and layouts that work from a small phone upward.",
  },
];

const STACK = [
  { label: "Framework", value: "Next.js App Router, React 19, TypeScript strict" },
  { label: "Interface", value: "Tailwind CSS v4 design tokens, Lucide icons, restrained motion" },
  { label: "Data", value: "Supabase Postgres, Authentication, Storage and Row Level Security" },
  { label: "Validation", value: "Zod schemas shared by server actions and forms" },
  { label: "Documents", value: "React PDF renderer with ATS-friendly templates" },
  {
    label: "Quality",
    value: "Vitest, React Testing Library, Playwright, ESLint, strict type checking",
  },
];

const STATUS = [
  {
    title: "Works today, without credentials",
    tone: "success" as const,
    items: [
      "Projects, evidence, skills, milestones and activity",
      "Resume builder with live preview and PDF export",
      "Public portfolio, section controls and Explore",
      "Portfolio analytics recorded from real visits",
      "Full interface in demo mode, clearly labelled",
    ],
  },
  {
    title: "Needs your configuration",
    tone: "warning" as const,
    items: [
      "Persistent accounts and data — Supabase URL and anon key",
      "Live GitHub import — OAuth client id and secret",
      "Encrypted GitHub tokens — a 32-byte encryption key",
      "Analytics writes in Supabase mode — service-role key",
      "Production session signing — AUTH_SECRET",
    ],
  },
];

export default function AboutPage() {
  return (
    <>
      <section
        className="border-border relative overflow-hidden border-b"
        aria-labelledby="about-title"
      >
        <div
          className="grid-backdrop pointer-events-none absolute inset-0 opacity-50"
          aria-hidden="true"
        />
        <div
          className="bg-violet/10 pointer-events-none absolute -top-32 right-1/4 h-80 w-96 rounded-full blur-3xl"
          aria-hidden="true"
        />
        <div className="container-page relative grid gap-8 py-14 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="max-w-2xl space-y-5">
            <Eyebrow>
              <Sparkles className="text-accent size-3" aria-hidden="true" />
              About Prooffolio
            </Eyebrow>
            <h1
              id="about-title"
              className="text-fg text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-[2.9rem]"
            >
              A portfolio should survive a second look.
            </h1>
            <p className="text-fg-muted text-base leading-relaxed">
              Most developer portfolios are a list of technologies next to a screenshot. They are
              quick to make and almost impossible to check. Prooffolio takes the opposite approach:
              the project comes first, the evidence sits beside it, and the skills are derived from
              the work rather than asserted separately.
            </p>
            <p className="text-fg-subtle text-sm leading-relaxed">
              It is built for people whose experience does not fit neatly on one page — students,
              self-taught developers, career switchers and junior engineers who have shipped real
              things and need a place to show them properly.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <ButtonLink href="/signup" size="md">
                Build Your Portfolio
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/explore" variant="secondary" size="md">
                <Compass className="size-4" aria-hidden="true" />
                Explore Developers
              </ButtonLink>
            </div>
          </div>

          <div className="border-border bg-surface shadow-card rounded-2xl border p-5">
            <p className="text-fg-subtle text-[11px] tracking-wider uppercase">In one sentence</p>
            <p className="text-fg mt-2 text-lg leading-snug font-medium">
              Prooffolio is a portfolio platform where every skill, project and milestone can point
              at the work behind it.
            </p>
            <dl className="border-border mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-sm">
              <div>
                <dt className="text-fg-subtle text-[11px] tracking-wider uppercase">Licence</dt>
                <dd className="text-fg mt-0.5">MIT</dd>
              </div>
              <div>
                <dt className="text-fg-subtle text-[11px] tracking-wider uppercase">Source</dt>
                <dd className="mt-0.5">
                  <a
                    href="https://github.com/lamansami7/prooffolio"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent inline-flex items-center gap-1 underline-offset-4 hover:underline"
                  >
                    <GitBranch className="size-3.5" aria-hidden="true" />
                    GitHub
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-fg-subtle text-[11px] tracking-wider uppercase">Data store</dt>
                <dd className="text-fg mt-0.5">Supabase Postgres</dd>
              </div>
              <div>
                <dt className="text-fg-subtle text-[11px] tracking-wider uppercase">Billing</dt>
                <dd className="text-fg mt-0.5">None</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section aria-label="Principles" className="border-border bg-canvas-elevated/50 border-b">
        <div className="container-page py-14 sm:py-16">
          <SectionHeading
            eyebrow="Principles"
            title="Five rules the product is built around"
            description="These are constraints, not slogans. They decide what gets built and what gets cut."
          />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRINCIPLES.map((principle) => {
              const Icon = principle.icon;
              return (
                <li
                  key={principle.title}
                  className="border-border bg-surface rounded-xl border p-5"
                >
                  <span className="border-border bg-canvas text-accent flex size-9 items-center justify-center rounded-lg border">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-fg mt-3 text-sm font-semibold">{principle.title}</h3>
                  <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">{principle.body}</p>
                </li>
              );
            })}
            <li className="border-border-strong flex flex-col justify-between gap-3 rounded-xl border border-dashed bg-transparent p-5">
              <div>
                <span className="border-border bg-canvas text-fg-subtle flex size-9 items-center justify-center rounded-lg border">
                  <Users className="size-4" aria-hidden="true" />
                </span>
                <h3 className="text-fg mt-3 text-sm font-semibold">Who it is for</h3>
                <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">
                  Students, self-taught developers, open-source contributors, career switchers and
                  junior engineers.
                </p>
              </div>
              <Link
                href="/features"
                className="text-accent inline-flex items-center gap-1 text-xs hover:underline"
              >
                Read the feature breakdown
                <ArrowRight className="size-3" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </section>

      <div className="container-page grid gap-10 py-14 sm:py-16 lg:grid-cols-[1fr_1fr]">
        <section aria-label="Privacy">
          <SectionHeading
            eyebrow="Privacy"
            title="Public by choice, not by default"
            description="A portfolio only works if you can share it. That is not a reason to expose everything else."
          />
          <ul className="mt-6 space-y-3">
            {[
              "Projects and evidence records each carry their own visibility. Nothing is public until you say so.",
              "Your portfolio has to be published before /u/your-username resolves. Unpublishing takes it offline.",
              "Email addresses and contact details are hidden unless you explicitly enable them.",
              "Analytics uses no cookies and stores no IP addresses — only a rotating salted hash for a unique-visit estimate.",
              "Uploaded files live in a private bucket and are streamed through an access-checked route.",
              "Authentication and authorization are checked on the server, and again by Postgres row-level security.",
            ].map((item) => (
              <li
                key={item}
                className="text-fg-muted flex items-start gap-2.5 text-sm leading-relaxed"
              >
                <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <p className="text-fg-subtle mt-4 text-xs leading-relaxed">
            The security model, threat assumptions and known limitations are documented alongside
            the code in the repository.
          </p>
        </section>

        <section aria-label="How it is built">
          <SectionHeading
            eyebrow="How it is built"
            title="Boring choices, on purpose"
            description="A stack that is easy to audit, deploy and hand to another developer."
          />
          <dl className="divide-border border-border bg-surface mt-6 divide-y rounded-xl border">
            {STACK.map((row) => (
              <div key={row.label} className="grid gap-1 p-4 sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="text-fg-subtle flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase">
                  <Code2 className="size-3" aria-hidden="true" />
                  {row.label}
                </dt>
                <dd className="text-fg-muted text-sm leading-relaxed">{row.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge variant="success">
              <Layers className="size-3" aria-hidden="true" />
              Server components by default
            </Badge>
            <Badge variant="accent">
              <Target className="size-3" aria-hidden="true" />
              Strict TypeScript
            </Badge>
            <Badge variant="neutral">
              <Lock className="size-3" aria-hidden="true" />
              RLS on every private table
            </Badge>
          </div>
        </section>
      </div>

      <section className="border-border bg-canvas-elevated/50 border-y" aria-label="Project status">
        <div className="container-page py-14 sm:py-16">
          <SectionHeading
            eyebrow="Status"
            title="What is built, and what needs a key"
            description="Prooffolio is designed to be useful before you configure anything, and honest about the difference between the two states."
            action={
              <ButtonLink href="/features#limitations" variant="secondary" size="sm">
                Configuration details
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </ButtonLink>
            }
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {STATUS.map((group) => (
              <Card key={group.title}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-fg text-sm font-semibold">{group.title}</h3>
                    <Badge variant={group.tone}>
                      {group.tone === "success" ? "Working" : "Setup needed"}
                    </Badge>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {group.items.map((item) => (
                      <li key={item} className="text-fg-muted flex items-start gap-2 text-sm">
                        <span
                          className={
                            group.tone === "success"
                              ? "bg-success mt-2 size-1 shrink-0 rounded-full"
                              : "bg-warning mt-2 size-1 shrink-0 rounded-full"
                          }
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-16" aria-label="Open source">
        <div className="border-border bg-surface rounded-2xl border p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <Badge variant="outline">Open source · MIT</Badge>
              <h2 className="text-fg text-xl font-semibold tracking-tight">
                Read the code before you trust the claims.
              </h2>
              <p className="text-fg-muted text-sm leading-relaxed">
                The repository contains the routes, the database migrations, the row-level security
                policies and the honest limitations documented above. If something here sounds
                better than it is, the source is the tie-breaker.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink
                href="https://github.com/lamansami7/prooffolio"
                external
                variant="secondary"
                size="md"
              >
                <GitBranch className="size-4" aria-hidden="true" />
                View repository
              </ButtonLink>
              <ButtonLink href="/signup" size="md">
                Start building
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
