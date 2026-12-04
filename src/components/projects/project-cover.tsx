import { cn } from "@/lib/utils";

/**
 * Deterministic cover art derived from the project name.
 *
 * Deliberately not a fake screenshot: a generated, decorative gradient with the
 * project's initial and category. Real screenshots live in evidence records.
 */
export function ProjectCover({
  name,
  category,
  imageUrl,
  className,
  size = "md",
}: {
  name: string;
  category?: string;
  imageUrl?: string | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const hue = hashHue(name);
  const heights = { sm: "h-20", md: "h-32", lg: "h-48" } as const;

  if (imageUrl) {
    return (
      <div
        className={cn(
          "bg-surface-hover relative overflow-hidden rounded-t-xl",
          heights[size],
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div
      className={cn("relative overflow-hidden rounded-t-xl", heights[size], className)}
      style={{
        backgroundImage: `linear-gradient(135deg, hsl(${hue} 46% 20%), hsl(${(hue + 48) % 360} 52% 11%))`,
      }}
      aria-hidden="true"
    >
      <svg
        className="absolute inset-0 size-full opacity-[0.16]"
        viewBox="0 0 200 120"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0 30H200M0 60H200M0 90H200M50 0V120M100 0V120M150 0V120"
          stroke="white"
          strokeWidth="0.5"
        />
      </svg>
      <div className="absolute inset-0 flex items-end justify-between gap-2 p-3">
        <span className="font-mono text-2xl leading-none font-semibold text-white/85">
          {initialsFor(name)}
        </span>
        {category ? (
          <span className="truncate rounded border border-white/15 bg-black/20 px-1.5 py-0.5 text-[10px] tracking-wider text-white/70 uppercase">
            {category}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function hashHue(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 360;
  }
  return hash;
}

function initialsFor(name: string): string {
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
