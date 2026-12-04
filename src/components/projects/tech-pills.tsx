import Link from "next/link";
import { cn } from "@/lib/utils";

export function TechPills({
  names,
  limit = 4,
  className,
  asLinksTo,
}: {
  names: string[];
  limit?: number;
  className?: string;
  asLinksTo?: string;
}) {
  if (names.length === 0) return null;
  const shown = names.slice(0, limit);
  const rest = names.length - shown.length;

  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Technologies">
      {shown.map((name) => (
        <li key={name}>
          {asLinksTo ? (
            <Link
              href={`${asLinksTo}?technology=${encodeURIComponent(name)}`}
              className="border-border bg-canvas text-fg-muted hover:border-border-strong hover:text-fg inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors"
            >
              {name}
            </Link>
          ) : (
            <span className="border-border bg-canvas text-fg-muted inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px]">
              {name}
            </span>
          )}
        </li>
      ))}
      {rest > 0 ? (
        <li>
          <span className="border-border text-fg-subtle inline-flex rounded-md border border-dashed px-2 py-0.5 font-mono text-[11px]">
            +{rest}
          </span>
        </li>
      ) : null}
    </ul>
  );
}
