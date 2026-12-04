import type { Metadata } from "next";
import {
  ArrowRight,
  BarChart3,
  BookText,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Cpu,
  FileText,
  FolderKanban,
  GitBranch,
  Globe,
  Layers,
  ListChecks,
  Lock,
  Paperclip,
  Sparkles,
  Tag,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { HeroPreview } from "@/components/marketing/hero-preview";
import { TechPills } from "@/components/projects/tech-pills";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MotionReveal } from "@/components/ui/motion";
import { Eyebrow, SectionHeading } from "@/components/ui/section";

export const metadata: Metadata = {
  title: { absolute: "Prooffolio — Build Your Work. Prove Your Skills." },
  description:
    "Turn your projects, technical skills, and development journey into a professional portfolio backed by real evidence. Projects, test reports, releases and the decisions behind them.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Prooffolio — Build Your Work. Prove Your Skills.",
    description:
      "Turn your projects, technical skills, and development journey into a professional portfolio backed by real evidence.",
    url: "/",
  },
};

const FEATURES = [
  {
    icon: FolderKanban,
    title: "Projects that read like case studies",
    description:
      "Not just a title and a screenshot. Record the problem, the constraints, what you tried, what broke and what you would do differently.",
    href: "/features#projects",
  },
  {
    icon: Paperclip,
    title: "Evidence attached to the claim",
    description:
      "Test reports, release notes, architecture write-ups, demo links and screenshots — each with its own visibility setting.",
    href: "/features#evidence",
  },
  {
    icon: GitBranch,
    title: "GitHub import with provenance",
    description:
      "Pull repository metadata through GitHub's API and keep it clearly labelled as GitHub-sourced, separate from your own words.",
    href: "/features#github",
  },
  {
    icon: Cpu,
    title: "Skills tied to real work",
    description:
      "No proficiency sliders and no “expert” badges. Each skill shows the projects that actually use it, with the evidence behind them.",
    href: "/features#skills",
  },
  {
    icon: ListChecks,
    title: "Milestones and a real activity log",
    description:
      "Track project steps from planning to deployment. The activity feed is written from your actions, never generated.",
    href: "/features#milestones",
  },
  {
    icon: FileText,
    title: "A resume that matches your portfolio",
    description:
      "Build an ATS-friendly resume from the same records, reorder the sections, preview it and export a PDF you have reviewed.",
    href: "/features#resume",
  },
];

const STEPS = [
  {
    title: "Create your account",
    description:
      "Sign up with email and a password. Your profile is private until you decide otherwise.",
  },
  {
    title: "Add or import projects",
    description:
      "Write a project up yourself, or import a repository you have access to. GitHub metadata stays labelled as GitHub-sourced.",
  },
  {
    title: "Attach the evidence",
    description:
      "Link the test report, the release, the design note, the deployment. Mark each item public or private individually.",
  },
  {
    title: "Publish and share",
    description:
      "Turn on your portfolio, share a single URL, and see real visit counts — not estimates.",
  },
];

const FAQS = [
  {
    question: "Is Prooffolio free?",
    answer:
      "Yes. This build has no billing, no subscriptions and no payment integration, so nothing can charge you. If you deploy it yourself, you pay your own hosting and database providers directly.",
  },
  {
    question: "Do I need a GitHub account?",
    answer:
      "No. Every project can be created and described by hand. GitHub import is optional and only becomes available once the OAuth app credentials are configured for the deployment.",
  },
  {
    question: "Does importing a repository verify my skills?",
    answer:
      "No, and we do not claim that. Importing copies public repository metadata such as the description, languages and stars. It is labelled “GitHub-sourced” so a reader can tell it apart from what you wrote. A repository proves code exists, not who wrote which line.",
  },
  {
    question: "Who can see my work?",
    answer:
      "Private by default. Each project has its own visibility, each evidence record has its own visibility, and your portfolio has to be published before either is reachable. Email addresses stay hidden unless you explicitly switch them on.",
  },
  {
    question: "What happens to my data?",
    answer:
      "In a configured deployment it lives in your own Supabase Postgres project, protected by row-level security. In the demo mode that runs without credentials, everything is kept in memory and resets when the server restarts — the interface says so on every screen.",
  },
  {
    question: "Can I export my resume?",
    answer:
      "Yes. The resume builder generates a real PDF from the content you entered. You see the preview, and you can choose section order and templates before downloading.",
  },
  {
    question: "What is not finished yet?",
    answer:
      "Live GitHub connections and persistent accounts need your own Supabase and GitHub OAuth credentials. Payment, team accounts and email digests are not implemented and are not advertised as working.",
  },
];

export default function MarketingHomePage() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden" aria-labelledby="hero-heading">
        <div
          className="grid-backdrop pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
        />
        <div
          className="bg-accent/10 pointer-events-none absolute -top-40 left-1/4 h-[32rem] w-[40rem] rounded-full blur-3xl"
          aria-hidden="true"
        />

        <div className="container-page relative grid gap-12 pt-14 pb-16 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-10 lg:pt-20 lg:pb-24">
          <div className="max-w-2xl">
            <Eyebrow>
              <Sparkles className="text-accent size-3" aria-hidden="true" />
              Proof, not adjectives
            </Eyebrow>

            <h1
              id="hero-heading"
              className="text-fg mt-5 text-[2.35rem] leading-[1.06] font-semibold tracking-tight sm:text-5xl lg:text-[3.4rem]"
            >
              Your Work Deserves More Than a Resume.
            </h1>

            <p className="text-fg-muted mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
              Turn your projects, technical skills, and development journey into a professional
              portfolio backed by real evidence.
            </p>

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <ButtonLink href="/signup" size="lg">
                Build Your Portfolio
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/explore" variant="secondary" size="lg">
                <Compass className="size-4" aria-hidden="true" />
                Explore Developers
              </ButtonLink>
            </div>

            <ul className="text-fg-subtle mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              {[
                { icon: Lock, label: "Private by default" },
                { icon: CheckCircle2, label: "No invented metrics" },
                { icon: GitBranch, label: "GitHub optional" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label} className="inline-flex items-center gap-1.5">
                    <Icon className="text-fg-subtle size-3.5" aria-hidden="true" />
                    {item.label}
                  </li>
                );
              })}
            </ul>

            <p className="text-fg-subtle mt-6 text-xs leading-relaxed">
              Already have an account?{" "}
              <Link href="/login" className="text-accent underline-offset-4 hover:underline">
                Sign in
              </Link>
              . Curious what actually works today? Read the{" "}
              <Link href="/features" className="text-accent underline-offset-4 hover:underline">
                feature breakdown
              </Link>
              .
            </p>
          </div>

          <MotionReveal className="lg:pl-2" delay={0.08}>
            <HeroPreview />
          </MotionReveal>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Claim vs proof                                                      */}
      {/* ------------------------------------------------------------------ */}
      <section
        className="border-border bg-canvas-elevated/50 border-y"
        aria-label="Why evidence matters"
      >
        <div className="container-page py-14 sm:py-16">
          <SectionHeading
            eyebrow="The problem"
            title="Most portfolios ask people to take your word for it."
            description="A list of technologies says what you have heard of. A project with a repository, tests and a write-up says what you can actually do. Prooffolio is built around that difference."
          />

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Card className="border-dashed bg-transparent shadow-none">
              <CardContent className="space-y-3 p-5">
                <Badge variant="outline">The usual portfolio</Badge>
                <p className="text-fg-muted font-mono text-sm">
                  React · TypeScript · PostgreSQL · Docker · “Passionate developer”
                </p>
                <p className="text-fg-subtle text-sm leading-relaxed">
                  Readable in five seconds, forgotten in ten. There is nothing to check, so a
                  reviewer either trusts it or moves on.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-5">
                <Badge variant="accent">A portfolio with proof</Badge>
                <p className="text-fg text-sm font-medium">
                  “Import a bank CSV, reconcile overlapping ranges idempotently.”
                </p>
                <ul className="text-fg-muted space-y-1.5 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      className="text-success mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    Repository, default branch and language
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      className="text-success mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    Test report, release notes and the trade-off you chose
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2
                      className="text-success mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    A reviewer can judge the work, not the adjectives
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Features                                                            */}
      {/* ------------------------------------------------------------------ */}
      <section id="features" className="scroll-mt-20" aria-label="Features">
        <div className="container-page py-16 sm:py-20">
          <SectionHeading
            eyebrow="What you get"
            title="Everything a reviewer needs, in one place."
            description="Six connected pieces, each doing one job. Nothing is decorative, and nothing claims more than it can show."
            action={
              <ButtonLink href="/features" variant="secondary" size="sm">
                Full feature breakdown
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </ButtonLink>
            }
          />

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title}>
                  <Link
                    href={feature.href}
                    className="group border-border bg-surface shadow-card hover:border-border-strong flex h-full flex-col gap-3 rounded-xl border p-5 transition-colors"
                  >
                    <span className="border-border bg-canvas text-accent flex size-9 items-center justify-center rounded-lg border">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-fg group-hover:text-accent text-sm font-semibold">
                      {feature.title}
                    </h3>
                    <p className="text-fg-muted text-sm leading-relaxed">{feature.description}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* How it works                                                        */}
      {/* ------------------------------------------------------------------ */}
      <section
        id="how-it-works"
        className="border-border bg-canvas-elevated/50 scroll-mt-20 border-y"
        aria-label="How it works"
      >
        <div className="container-page py-16 sm:py-20">
          <SectionHeading
            eyebrow="How it works"
            title="Four steps, no ceremony."
            description="You can have a shareable page after one afternoon — or after twenty minutes if you import a repository."
          />

          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="border-border bg-surface relative rounded-xl border p-5"
              >
                <span className="text-accent font-mono text-xs">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="text-fg mt-3 text-sm font-semibold">{step.title}</h3>
                <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">{step.description}</p>
              </li>
            ))}
          </ol>

          <div className="mt-6">
            <ButtonLink href="/signup" size="sm">
              Start with step one
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Example portfolio                                                   */}
      {/* ------------------------------------------------------------------ */}
      <section id="example" className="scroll-mt-20" aria-label="Example portfolio">
        <div className="container-page py-16 sm:py-20">
          <SectionHeading
            eyebrow="What a published portfolio looks like"
            title="A profile a reviewer can check in a minute."
            description="Below is demonstration content that ships with the app so you can see the structure. It is not a real person, and the numbers are not real."
            action={
              <Badge variant="warning">
                <Sparkles className="size-3" aria-hidden="true" />
                Demonstration content
              </Badge>
            }
          />

          <div className="border-border bg-surface shadow-card mt-8 overflow-hidden rounded-2xl border">
            <div className="border-border bg-canvas-elevated/60 flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-center sm:gap-5">
              <Avatar name="Jordan Reyes" size="xl" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-fg text-lg font-semibold tracking-tight">Jordan Reyes</h3>
                  <Badge variant="outline">Demonstration profile</Badge>
                </div>
                <p className="text-fg-muted text-sm">
                  Full-stack developer building small, well-tested tools · Manchester, UK
                </p>
                <TechPills
                  names={["TypeScript", "React", "Next.js", "PostgreSQL", "Docker"]}
                  limit={5}
                  className="pt-1"
                />
              </div>
              <ButtonLink href="/explore" variant="secondary" size="sm" className="sm:self-start">
                <Compass className="size-3.5" aria-hidden="true" />
                Open Explore
              </ButtonLink>
            </div>

            <div className="grid gap-5 p-5 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-fg text-sm font-semibold">Featured project</h4>
                  <Badge variant="success">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    Completed
                  </Badge>
                </div>

                <div className="border-border bg-canvas rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h5 className="text-fg text-sm font-semibold">Ledgerline</h5>
                      <p className="text-fg-subtle text-xs">Web application · 2025</p>
                    </div>
                    <Badge variant="accent">Featured</Badge>
                  </div>
                  <p className="text-fg-muted mt-2 text-sm leading-relaxed">
                    A personal finance tracker that reconciles bank CSVs and flags duplicate
                    transactions. Imports are idempotent at the database level, so overlapping date
                    ranges cannot double-count.
                  </p>
                  <TechPills
                    names={["TypeScript", "Next.js", "PostgreSQL", "SQL"]}
                    limit={4}
                    className="mt-3"
                  />
                </div>

                <div>
                  <h4 className="text-fg text-sm font-semibold">Selected evidence</h4>
                  <ul className="mt-2 space-y-2">
                    {[
                      {
                        icon: ClipboardCheck,
                        title: "Test report — 78 unit / 12 integration tests",
                        meta: "Public · CI run link",
                      },
                      {
                        icon: Tag,
                        title: "v0.4.0 release notes",
                        meta: "Public · release link",
                      },
                      {
                        icon: BookText,
                        title: "Reconciliation design note",
                        meta: "Public · documentation",
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <li
                          key={item.title}
                          className="border-border bg-surface flex items-start gap-2.5 rounded-lg border px-3 py-2.5"
                        >
                          <Icon
                            className="text-fg-subtle mt-0.5 size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-fg truncate text-xs font-medium">{item.title}</p>
                            <p className="text-fg-subtle text-[11px]">{item.meta}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <div className="border-border bg-canvas rounded-xl border p-4">
                  <h4 className="text-fg text-sm font-semibold">About</h4>
                  <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">
                    “I build small, well-tested tools and write down what I learned. Every project
                    below links to the repository, the tests, or the notes I kept while building
                    it.”
                  </p>
                </div>

                <div className="border-border bg-canvas rounded-xl border p-4">
                  <h4 className="text-fg text-sm font-semibold">Delivery progress</h4>
                  <ul className="mt-2 space-y-2 text-xs">
                    {[
                      ["CSV import pipeline", "Completed"],
                      ["Duplicate detection", "Completed"],
                      ["Reporting dashboard", "Completed"],
                      ["Tests and deployment", "Completed"],
                    ].map(([title, status]) => (
                      <li key={title} className="flex items-center justify-between gap-2">
                        <span className="text-fg-muted">{title}</span>
                        <span className="text-success inline-flex items-center gap-1">
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          {status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-border bg-canvas rounded-xl border p-4">
                  <h4 className="text-fg text-sm font-semibold">Portfolio analytics</h4>
                  <p className="text-fg-muted mt-1.5 text-xs leading-relaxed">
                    Visits are counted only after someone actually opens the page, with no cookies
                    and no stored IP addresses. A brand-new portfolio correctly shows zero.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Benefits                                                            */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-border bg-canvas-elevated/50 border-y" aria-label="Who it is for">
        <div className="container-page py-16 sm:py-20">
          <SectionHeading
            eyebrow="Who it is for"
            title="Built for people with work to show, not titles to lean on."
          />

          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Users,
                title: "Students",
                description:
                  "Coursework and side projects are real experience. Structure them so an internship reviewer can see the decisions, not just the grade.",
              },
              {
                icon: Target,
                title: "Self-taught developers",
                description:
                  "No computer science degree to point at. Point at the working software, the tests and the write-up instead.",
              },
              {
                icon: Layers,
                title: "Junior engineers",
                description:
                  "Build the evidence file for your next role while you work. It is easier to record a release today than to reconstruct it in a year.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="border-border bg-surface rounded-xl border p-5">
                  <span className="border-border bg-canvas text-accent flex size-9 items-center justify-center rounded-lg border">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-fg mt-3 text-sm font-semibold">{item.title}</h3>
                  <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">{item.description}</p>
                </li>
              );
            })}
          </ul>

          <p className="text-fg-subtle mt-6 max-w-3xl text-sm leading-relaxed">
            The same tool suits open-source contributors, career switchers and anyone who has ever
            written “various projects” on a CV and hoped nobody asked.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* FAQ                                                                 */}
      {/* ------------------------------------------------------------------ */}
      <section id="faq" className="scroll-mt-20" aria-label="Frequently asked questions">
        <div className="container-page grid gap-8 py-16 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading
              eyebrow="Questions"
              title="Straight answers"
              description="Including the ones about what is not built yet."
            />
            <div className="border-border bg-surface mt-5 rounded-xl border p-4">
              <p className="text-fg-muted flex items-start gap-2 text-xs leading-relaxed">
                <Globe className="text-fg-subtle mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                This project is open source. The README documents exactly which integrations need
                credentials.
              </p>
              <a
                href="https://github.com/lamansami7/prooffolio"
                target="_blank"
                rel="noreferrer noopener"
                className="text-accent mt-2 inline-flex items-center gap-1 text-xs underline-offset-4 hover:underline"
              >
                <GitBranch className="size-3" aria-hidden="true" />
                Read the repository
              </a>
            </div>
          </div>

          <div className="space-y-2.5">
            {FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group border-border bg-surface open:border-border-strong rounded-xl border p-4 transition-colors"
              >
                <summary className="text-fg flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span
                    className="border-border text-fg-subtle flex size-5 shrink-0 items-center justify-center rounded-full border transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    <span className="text-base leading-none">+</span>
                  </span>
                </summary>
                <p className="text-fg-muted mt-2.5 pr-8 text-sm leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Final CTA                                                           */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-border border-t" aria-labelledby="cta-heading">
        <div className="container-page py-16 sm:py-20">
          <div className="border-border bg-surface relative overflow-hidden rounded-2xl border p-8 sm:p-10">
            <div
              className="bg-accent/10 pointer-events-none absolute -top-24 -right-24 size-72 rounded-full blur-3xl"
              aria-hidden="true"
            />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl space-y-2">
                <div className="text-fg-subtle flex items-center gap-2 text-xs">
                  <BarChart3 className="text-accent size-3.5" aria-hidden="true" />
                  Start with one project
                </div>
                <h2
                  id="cta-heading"
                  className="text-fg text-2xl font-semibold tracking-tight sm:text-3xl"
                >
                  The work is already done. Give it a place to be seen.
                </h2>
                <p className="text-fg-muted text-sm leading-relaxed">
                  Build the portfolio you would want to receive if you were hiring. Free to use, no
                  payments, and your private notes stay private.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <ButtonLink href="/signup" size="lg">
                  Build Your Portfolio
                  <ArrowRight className="size-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="/explore" variant="secondary" size="lg">
                  Explore Developers
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
