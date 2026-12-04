"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * The Prooffolio mark: an open bracket (a portfolio entry) containing a check
 * (the proof). Rendered as inline SVG so it inherits the current colour and
 * stays sharp at every size.
 *
 * Gradient IDs must be unique per instance: a header and a footer both render
 * the mark, and duplicate IDs would make the second reference the first's paint.
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const backgroundId = `pf-mark-bg-${uid}`;
  const checkId = `pf-mark-check-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-7", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect x="1" y="1" width="30" height="30" rx="8" fill={`url(#${backgroundId})`} />
      <rect x="1" y="1" width="30" height="30" rx="8" stroke="currentColor" strokeOpacity="0.18" />
      <path
        d="M11 9.5H8.5V22.5H11M21 9.5H23.5V22.5H21"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12.4 16.2L15.2 19L20.2 13.4"
        stroke={`url(#${checkId})`}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient
          id={backgroundId}
          x1="2"
          y1="2"
          x2="30"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="var(--accent)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--violet)" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id={checkId} x1="12" y1="19" x2="21" y2="13" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--violet)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
  showWordmark = true,
}: {
  className?: string;
  href?: string;
  showWordmark?: boolean;
}) {
  return (
    <a
      href={href}
      className={cn(
        "group text-fg inline-flex items-center gap-2.5 rounded-md transition-opacity hover:opacity-90",
        className,
      )}
      aria-label="Prooffolio — home"
    >
      <LogoMark className="size-8 transition-transform duration-300 group-hover:-rotate-3" />
      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight">
            Prooffolio<span className="text-accent">.</span>
          </span>
          <span className="text-fg-subtle mt-0.5 text-[10px] tracking-[0.18em] uppercase">
            Proof, not adjectives
          </span>
        </span>
      ) : null}
    </a>
  );
}
