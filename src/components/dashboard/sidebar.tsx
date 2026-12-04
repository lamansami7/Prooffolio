"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DASHBOARD_NAV_ITEMS } from "@/components/dashboard/nav-items";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

export function DashboardSidebar({
  username,
  isPublished,
  isDemo,
}: {
  username: string;
  isPublished: boolean;
  isDemo: boolean;
}) {
  const pathname = usePathname();

  return (
    <aside className="border-border bg-canvas-elevated/60 hidden border-r lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
      <div className="border-border flex h-16 items-center border-b px-5">
        <Link href="/" className="flex items-center gap-2 rounded-md" aria-label="Prooffolio home">
          <LogoMark className="size-7" />
          <span className="text-sm font-semibold tracking-tight">
            Prooffolio<span className="text-accent">.</span>
          </span>
        </Link>
      </div>

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-0.5">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const exact = "exact" in item && item.exact === true;
            const active = exact ? pathname === item.href : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-surface-hover text-fg font-medium"
                      : "text-fg-muted hover:bg-surface-hover/60 hover:text-fg",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4",
                      active ? "text-accent" : "text-fg-subtle group-hover:text-fg-muted",
                    )}
                    aria-hidden="true"
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-border space-y-3 border-t p-3">
        <Link
          href={`/u/${username}`}
          className="border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors"
        >
          <span className="truncate">/u/{username}</span>
          <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
        </Link>
        <p className="text-fg-subtle flex items-center gap-1.5 px-1 text-[11px]">
          <span
            className={cn("size-1.5 rounded-full", isPublished ? "bg-success" : "bg-fg-subtle")}
            aria-hidden="true"
          />
          {isPublished ? "Portfolio published" : "Portfolio not published"}
        </p>
        {isDemo ? (
          <p className="border-warning/30 bg-warning-soft text-warning rounded-md border px-2 py-1.5 text-[11px] leading-snug">
            Demo mode: sample data lives in memory and resets on restart.
          </p>
        ) : null}
      </div>
    </aside>
  );
}
