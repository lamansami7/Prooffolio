import Link from "next/link";
import { LogoMark } from "@/components/ui/logo";
import { isDemoMode } from "@/lib/env";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "Pricing", href: "/pricing" },
      { label: "Explore developers", href: "/explore" },
      { label: "Build your portfolio", href: "/signup" },
    ],
  },
  {
    title: "Platform",
    links: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/signup" },
      { label: "Forgot password", href: "/forgot-password" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "About Prooffolio", href: "/about" },
      {
        label: "Source on GitHub",
        href: "https://github.com/lamansami7/prooffolio",
        external: true,
      },
      {
        label: "MIT licence",
        href: "https://github.com/lamansami7/prooffolio/blob/main/LICENSE",
        external: true,
      },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-border bg-canvas-elevated/60 border-t">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-3">
          <div className="text-fg flex items-center gap-2">
            <LogoMark className="size-7" />
            <span className="text-sm font-semibold">
              Prooffolio<span className="text-accent">.</span>
            </span>
          </div>
          <p className="text-fg-muted max-w-xs text-sm leading-relaxed">
            Build your work. Prove your skills. A portfolio that shows the code, the tests and the
            decisions — not just the job titles.
          </p>
          {isDemoMode ? (
            <p className="border-warning/30 bg-warning-soft text-warning inline-flex rounded-md border px-2 py-1 text-[11px] font-medium">
              Running in demo mode — data resets on restart
            </p>
          ) : null}
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2 className="text-fg-subtle text-xs font-semibold tracking-wider uppercase">
              {column.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  {"external" in link && link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-fg-muted hover:text-fg text-sm transition-colors"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      className="text-fg-muted hover:text-fg text-sm transition-colors"
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-border border-t">
        <div className="container-page text-fg-subtle flex flex-col gap-2 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Prooffolio. Released under the MIT licence.</p>
          <p>Built with Next.js, TypeScript and Supabase. Evidence over adjectives.</p>
        </div>
      </div>
    </footer>
  );
}
