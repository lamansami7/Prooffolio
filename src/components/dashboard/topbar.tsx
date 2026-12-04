import { LogOut, Plus, Settings, User } from "lucide-react";
import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { DASHBOARD_NAV_ITEMS } from "@/components/dashboard/nav-items";
import { MobileNav } from "@/components/ui/mobile-nav";
import { LogoMark } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme";
import { SubmitButton } from "@/components/ui/submit-button";

export function DashboardTopbar({
  displayName,
  email,
  username,
  isDemo,
}: {
  displayName: string;
  email: string;
  username: string;
  isDemo: boolean;
}) {
  return (
    <div className="border-border bg-canvas/85 sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3 lg:hidden">
        <MobileNav
          title="Dashboard"
          items={DASHBOARD_NAV_ITEMS.map((item) => ({ label: item.label, href: item.href }))}
          footer={
            <div className="space-y-2">
              <ButtonLink href="/dashboard/projects/new" size="sm" className="w-full">
                <Plus className="size-3.5" aria-hidden="true" />
                New project
              </ButtonLink>
              <Link
                href={`/u/${username}`}
                className="text-fg-muted hover:text-fg block text-center text-xs"
              >
                View public portfolio
              </Link>
              <form action={signOutAction}>
                <SubmitButton
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  pendingLabel="Signing out…"
                >
                  Sign out
                </SubmitButton>
              </form>
            </div>
          }
        />
        <Link href="/dashboard" className="flex items-center gap-2 rounded-md lg:hidden">
          <LogoMark className="size-6" />
          <span className="text-sm font-semibold">Prooffolio</span>
        </Link>
      </div>

      <div className="hidden lg:block">
        <p className="text-fg-subtle text-xs">Workspace</p>
        <p className="text-fg text-sm font-medium">{displayName}</p>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <ButtonLink
          href="/dashboard/projects/new"
          size="sm"
          variant="secondary"
          className="hidden sm:inline-flex"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          New project
        </ButtonLink>

        <details className="group relative">
          <summary
            className="border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg flex cursor-pointer list-none items-center gap-2 rounded-full border p-1 pr-2 text-xs transition-colors [&::-webkit-details-marker]:hidden"
            aria-label="Account menu"
          >
            <Avatar name={displayName} size="sm" />
            <span className="hidden max-w-24 truncate sm:inline">{displayName}</span>
          </summary>
          <div className="border-border-strong bg-surface-raised shadow-lifted absolute right-0 z-50 mt-2 w-60 rounded-xl border p-1.5">
            <div className="border-border border-b px-2.5 py-2">
              <p className="text-fg truncate text-sm font-medium">{displayName}</p>
              <p className="text-fg-subtle truncate text-xs">{email}</p>
              {isDemo ? (
                <p className="border-warning/30 bg-warning-soft text-warning mt-1 inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium">
                  Demo workspace
                </p>
              ) : null}
            </div>
            <Link
              href="/dashboard/settings"
              className="text-fg-muted hover:bg-surface-hover hover:text-fg flex items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors"
            >
              <User className="size-3.5" aria-hidden="true" />
              Profile & settings
            </Link>
            <Link
              href={`/u/${username}`}
              className="text-fg-muted hover:bg-surface-hover hover:text-fg flex items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors"
            >
              <Settings className="size-3.5" aria-hidden="true" />
              Public portfolio
            </Link>
            <form action={signOutAction}>
              <SubmitButton
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                pendingLabel="Signing out…"
                aria-label="Sign out"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                Sign out
              </SubmitButton>
            </form>
          </div>
        </details>
      </div>
    </div>
  );
}
