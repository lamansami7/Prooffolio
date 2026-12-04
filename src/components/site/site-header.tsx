import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { MobileNav } from "@/components/ui/mobile-nav";
import { ThemeToggle } from "@/components/ui/theme";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { getSessionUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";

const NAV_ITEMS = [
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
  { label: "Explore", href: "/explore" },
  { label: "About", href: "/about" },
];

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="border-border/70 bg-canvas/85 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-fg-muted hover:bg-surface-hover/60 hover:text-fg rounded-md px-3 py-2 text-sm transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <ButtonLink href="/dashboard" size="sm" className="hidden md:inline-flex">
              Dashboard
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm" className="hidden md:inline-flex">
                Sign in
              </ButtonLink>
              <ButtonLink href="/signup" size="sm" className="hidden md:inline-flex">
                Build your portfolio
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </ButtonLink>
            </>
          )}

          <MobileNav
            title="Prooffolio"
            items={
              user
                ? [...NAV_ITEMS, { label: "Dashboard", href: "/dashboard" }]
                : [
                    ...NAV_ITEMS,
                    { label: "Sign in", href: "/login" },
                    { label: "Create account", href: "/signup" },
                  ]
            }
            footer={
              <div className="space-y-2">
                <ButtonLink href={user ? "/dashboard" : "/signup"} className="w-full" size="md">
                  {user ? "Open dashboard" : "Build your portfolio"}
                </ButtonLink>
                {!user ? (
                  <p className="text-fg-subtle text-center text-xs">
                    Already have an account?{" "}
                    <Link href="/login" className="text-accent underline-offset-4 hover:underline">
                      Sign in
                    </Link>
                  </p>
                ) : null}
                {isDemoMode ? (
                  <p className="border-warning/30 bg-warning-soft text-warning rounded-md border px-2 py-1.5 text-center text-[11px]">
                    Demo mode — data is stored in memory
                  </p>
                ) : null}
              </div>
            }
          />
        </div>
      </div>
    </header>
  );
}
