import type { Metadata } from "next";
import { AlertTriangle, ArrowRight, Check, GitBranch, Info, Minus, Sparkles } from "lucide-react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Eyebrow, SectionHeading } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Prooffolio is free to use and contains no payment integration. The Free tier is the whole product today; the Pro tier is shown as planned and cannot be purchased.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Prooffolio pricing — free, with no checkout",
    description:
      "There is no billing code in this build. Here is what is included today and what is only planned.",
    url: "/pricing",
  },
};

const FREE_FEATURES = [
  "Unlimited projects, evidence records, skills and milestones",
  "GitHub repository import (once OAuth is configured)",
  "Project evidence with per-record visibility",
  "Resume builder with three templates and PDF export",
  "Public portfolio at /u/your-username with section controls",
  "Privacy-conscious portfolio and project analytics",
  "Dark and light themes, keyboard-accessible interface",
  "Row-level security on every private table in Supabase deployments",
];

const PLANNED_FEATURES = [
  "Team workspaces with more than one maintainer",
  "Custom domains for published portfolios",
  "Scheduled PDF exports and shareable resume links",
  "Managed hosting with storage included",
];

const FAQS = [
  {
    question: "Do I need to pay to publish a portfolio?",
    answer:
      "No. Publishing is a switch on your portfolio settings, not a paid feature. There is no card field anywhere in the application.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "There is nothing to trial. The product is free and there is no billing system to convert you into later.",
  },
  {
    question: "Why show a Pro tier at all?",
    answer:
      "Because hiding future direction is worse than stating it plainly. The Pro card is labelled “planned, not available”, has no checkout, and lists capabilities that do not exist yet. If those items never ship, the card stays a plan.",
  },
  {
    question: "What does running Prooffolio actually cost?",
    answer:
      "If you deploy it yourself, you pay your database and hosting providers directly at their normal rates. Prooffolio adds no markup because it processes no payments. Demo mode requires no external services at all.",
  },
  {
    question: "Will Pro ever be a subscription?",
    answer:
      "Undecided, and not implemented. If a paid tier is ever built, pricing and terms will be documented before any checkout exists — not after.",
  },
];

export default function PricingPage() {
  return (
    <>
      <section
        className="border-border relative overflow-hidden border-b"
        aria-labelledby="pricing-title"
      >
        <div
          className="grid-backdrop pointer-events-none absolute inset-0 opacity-50"
          aria-hidden="true"
        />
        <div className="container-page relative py-14 sm:py-20">
          <div className="max-w-3xl space-y-5">
            <Eyebrow>
              <Sparkles className="text-accent size-3" aria-hidden="true" />
              Pricing
            </Eyebrow>
            <h1
              id="pricing-title"
              className="text-fg text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-[2.9rem]"
            >
              Free to use. Honest about the rest.
            </h1>
            <p className="text-fg-muted max-w-2xl text-base leading-relaxed">
              This build contains no payment integration: no checkout, no invoices, no billing
              tables. The Free column is the entire product today. The Pro column is a plan and is
              clearly marked as not purchasable.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <ButtonLink href="/signup" size="md">
                Create a free account
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/features" variant="secondary" size="md">
                See what is included
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-14 sm:py-16">
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Free */}
          <Card className="border-border-accent/60 relative overflow-hidden">
            <div
              className="bg-accent/10 pointer-events-none absolute -top-16 -right-16 size-48 rounded-full blur-3xl"
              aria-hidden="true"
            />
            <CardHeader className="relative space-y-2 p-6 pb-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-fg text-lg font-semibold">Free</h2>
                <Badge variant="success">
                  <Check className="size-3" aria-hidden="true" />
                  Available today
                </Badge>
              </div>
              <p className="text-fg-muted text-sm">
                The complete product. No card, no trial timer, no feature gates.
              </p>
              <p className="flex items-baseline gap-2 pt-2">
                <span className="text-fg font-mono text-4xl font-semibold tracking-tight">$0</span>
                <span className="text-fg-subtle text-sm">no billing code in this build</span>
              </p>
            </CardHeader>
            <CardContent className="relative space-y-4 p-6 pt-5">
              <ButtonLink href="/signup" size="md" className="w-full">
                Build Your Portfolio
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ul className="space-y-2">
                {FREE_FEATURES.map((feature) => (
                  <li key={feature} className="text-fg-muted flex items-start gap-2 text-sm">
                    <Check className="text-success mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span className="leading-relaxed">{feature}</span>
                  </li>
                ))}
              </ul>
              <p className="border-border bg-canvas text-fg-subtle rounded-lg border p-3 text-xs leading-relaxed">
                Live GitHub import, persistent accounts and analytics writes need your own
                credentials. Until they are configured, the app runs in demo mode with labelled
                sample data — see the{" "}
                <Link
                  href="/features#limitations"
                  className="text-accent underline-offset-4 hover:underline"
                >
                  configuration list
                </Link>
                .
              </p>
            </CardContent>
          </Card>

          {/* Pro (planned) */}
          <Card className="bg-canvas-elevated/40 border-dashed">
            <CardHeader className="space-y-2 p-6 pb-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-fg-muted text-lg font-semibold">Pro</h2>
                <Badge variant="warning">
                  <AlertTriangle className="size-3" aria-hidden="true" />
                  Planned · not available
                </Badge>
              </div>
              <p className="text-fg-muted text-sm">
                A direction, not a product. Nothing on this card can be bought, and none of it is
                implemented in this build.
              </p>
              <p className="flex items-baseline gap-2 pt-2">
                <span className="text-fg-subtle font-mono text-4xl font-semibold tracking-tight">
                  —
                </span>
                <span className="text-fg-subtle text-sm">no price, no checkout</span>
              </p>
            </CardHeader>
            <CardContent className="space-y-4 p-6 pt-5">
              <div
                className="border-border-strong text-fg-subtle flex h-10 w-full items-center justify-center rounded-lg border border-dashed px-4 text-sm"
                role="note"
              >
                Not purchasable — there is no payment integration
              </div>
              <ul className="space-y-2">
                {PLANNED_FEATURES.map((feature) => (
                  <li key={feature} className="text-fg-subtle flex items-start gap-2 text-sm">
                    <Minus className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span className="leading-relaxed">
                      {feature}
                      <span className="border-border ml-1.5 rounded border px-1 py-0.5 text-[10px] tracking-wide uppercase">
                        planned
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-border bg-canvas text-fg-subtle rounded-lg border p-3 text-xs leading-relaxed">
                These items are intentions, not commitments. If you need them today, Prooffolio is
                not the right tool yet.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <Alert tone="info" title="No payment processor is connected">
            There is no Stripe, Paddle or invoice flow in the codebase. No page asks for card
            details, and no feature is locked behind a purchase. If that changes, this page will say
            so before a checkout exists.
          </Alert>
        </div>

        <section className="mt-14" aria-label="What running it costs">
          <SectionHeading
            eyebrow="Total cost of ownership"
            title="What running it actually costs"
            description="Prooffolio is open source. It does not resell hosting, storage or database capacity, so the only costs are the ones your providers charge you directly."
          />
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "Demo mode",
                cost: "No external services",
                body: "Run the app locally with no credentials. Everything works against an in-memory adapter and is labelled as sample data.",
              },
              {
                title: "Self-hosted",
                cost: "Your provider bills",
                body: "Supabase, Vercel and GitHub each have their own plans. You pay them, not us. A free tier on each is usually enough for a personal portfolio.",
              },
              {
                title: "This build",
                cost: "No markup, no licence fee",
                body: "MIT licensed. No seats, no per-project charge, no usage metering inside the application.",
              },
            ].map((item) => (
              <div key={item.title} className="border-border bg-surface rounded-xl border p-5">
                <p className="text-fg-subtle text-xs tracking-wider uppercase">{item.title}</p>
                <p className="text-fg mt-2 text-sm font-medium">{item.cost}</p>
                <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14" aria-label="Pricing questions">
          <SectionHeading eyebrow="Questions" title="Pricing questions, answered plainly" />
          <div className="mt-6 space-y-2.5">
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

          <div className="border-border bg-canvas-elevated/60 text-fg-muted mt-6 flex flex-wrap items-center gap-4 rounded-xl border p-4 text-sm">
            <Info className="text-fg-subtle size-4 shrink-0" aria-hidden="true" />
            <p className="min-w-0 flex-1">
              Want to verify the claim? Search the repository for a payment dependency — there is
              none.
            </p>
            <a
              href="https://github.com/lamansami7/prooffolio"
              target="_blank"
              rel="noreferrer noopener"
              className="text-accent inline-flex items-center gap-1 text-xs underline-offset-4 hover:underline"
            >
              <GitBranch className="size-3" aria-hidden="true" />
              Inspect the source
            </a>
          </div>
        </section>

        <section
          className="border-border bg-surface mt-14 rounded-2xl border p-6 sm:p-8"
          aria-label="Get started"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl space-y-1.5">
              <h2 className="text-fg text-xl font-semibold tracking-tight">
                Start free. Stay free.
              </h2>
              <p className="text-fg-muted text-sm leading-relaxed">
                Create an account and publish one project. If the product is useful, keep using it —
                there is no upgrade prompt waiting.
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
    </>
  );
}
