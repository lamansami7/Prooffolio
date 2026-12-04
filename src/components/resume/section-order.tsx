"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { ResumeSection } from "@/lib/types";
import { RESUME_SECTION_LABELS } from "@/lib/resume/types";

/**
 * Reorder resume sections.
 *
 * Movement uses real buttons (keyboard operable, labelled for screen readers)
 * and writes the resulting order into a hidden input so the surrounding form
 * submits it with everything else.
 */
export function SectionOrder({
  value,
  onChange,
}: {
  value: ResumeSection[];
  onChange: (next: ResumeSection[]) => void;
}) {
  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) return;
    next[index] = swap;
    next[target] = current;
    onChange(next);
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name="sectionOrder" value={value.join(",")} />
      <ol className="space-y-1.5">
        {value.map((key, index) => {
          const label = RESUME_SECTION_LABELS[key];
          return (
            <li
              key={key}
              className="border-border bg-canvas flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5"
            >
              <span className="text-fg flex items-center gap-2 text-xs">
                <span className="text-fg-subtle font-mono text-[10px]">{index + 1}</span>
                {label}
              </span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${label} up`}
                  className="border-border text-fg-muted hover:border-border-strong hover:text-fg inline-flex size-6 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="size-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === value.length - 1}
                  aria-label={`Move ${label} down`}
                  className="border-border text-fg-muted hover:border-border-strong hover:text-fg inline-flex size-6 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowDown className="size-3" aria-hidden="true" />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-fg-subtle text-[11px] leading-relaxed">
        Sections with no content are skipped in the PDF. Only what you have recorded is included.
      </p>
    </div>
  );
}
