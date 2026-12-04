import Link from "next/link";
import { cn } from "@/lib/utils";

/** Server-rendered tab navigation: real links, so they work without JavaScript. */
export function LinkTabs({
  items,
  current,
  className,
  ariaLabel = "Views",
}: {
  items: { label: string; href: string; count?: number }[];
  current: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "border-border bg-surface flex flex-wrap gap-1 rounded-lg border p-1",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.href === current;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
              active
                ? "bg-surface-hover text-fg font-medium"
                : "text-fg-muted hover:bg-surface-hover/60 hover:text-fg",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className="bg-canvas text-fg-subtle rounded-full px-1.5 font-mono text-[10px]">
                {item.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
