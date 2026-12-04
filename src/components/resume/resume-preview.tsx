import type { ResumeDocument, ResumeSectionBlock } from "@/lib/resume/types";
import { sectionHasContent } from "@/lib/resume/types";
import { cn } from "@/lib/utils";

/**
 * Presentational resume preview.
 *
 * Always renders on a white sheet with dark text — it represents paper, so it
 * must not inherit the app's dark theme. The same document object drives the
 * PDF export, so the preview and the PDF stay in sync.
 */
export function ResumePreview({
  document,
  showPlaceholders = false,
  className,
}: {
  document: ResumeDocument;
  showPlaceholders?: boolean;
  className?: string;
}) {
  const template = document.template;
  const compact = template === "compact";

  return (
    <article
      className={cn(
        "print-sheet shadow-lifted mx-auto w-full max-w-[820px] rounded-sm bg-white text-neutral-900 ring-1 ring-black/10",
        compact ? "px-7 py-8 sm:px-9 sm:py-10" : "px-8 py-10 sm:px-11 sm:py-12",
        className,
      )}
      style={{
        fontFamily:
          template === "classic"
            ? 'Georgia, "Times New Roman", Times, serif'
            : 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
      aria-label="Resume preview"
    >
      <header
        className={cn(
          "border-neutral-200",
          template === "classic" ? "text-center" : "text-left",
          template === "modern" ? "border-l-[3px] border-l-blue-600 pl-3" : "",
        )}
      >
        <h2
          className={cn(
            "font-semibold tracking-tight text-neutral-900",
            compact ? "text-xl" : "text-[26px]",
            template === "modern" && !compact ? "text-blue-700" : "",
            template === "classic" ? "tracking-[0.06em] uppercase" : "",
          )}
        >
          {document.name}
        </h2>

        {document.contactItems.length > 0 ? (
          <p
            className={cn(
              "mt-1.5 text-[11px] leading-relaxed text-neutral-600",
              template === "classic" ? "text-center" : "text-left",
            )}
          >
            {document.contactItems.join("   ·   ")}
          </p>
        ) : (
          <p className="mt-1.5 text-[11px] text-neutral-400 italic">
            No contact details yet — add what you are comfortable sharing.
          </p>
        )}
      </header>

      <div className={cn(compact ? "mt-4 space-y-3" : "mt-6 space-y-5")}>
        {document.sections.map((section) => (
          <PreviewSection
            key={section.key}
            section={section}
            template={template}
            showPlaceholders={showPlaceholders}
          />
        ))}
      </div>

      {document.isEmpty ? (
        <p className="mt-6 text-[10.5px] text-neutral-400 italic">
          This resume has no sections yet. Add experience, projects or education and it will appear
          here.
        </p>
      ) : null}
    </article>
  );
}

const headingClasses = {
  classic:
    "border-b border-neutral-300 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-900",
  modern: "text-[10.5px] font-semibold uppercase tracking-[0.12em] text-blue-700",
  compact: "text-[9.5px] font-bold uppercase tracking-[0.12em] text-neutral-900",
} as const;

function PreviewSection({
  section,
  template,
  showPlaceholders,
}: {
  section: ResumeSectionBlock;
  template: ResumeDocument["template"];
  showPlaceholders: boolean;
}) {
  const hasContent = sectionHasContent(section);

  return (
    <section aria-label={section.heading}>
      <h3 className={headingClasses[template]}>{section.heading}</h3>

      {!hasContent && showPlaceholders ? (
        <p className="mt-1.5 text-[10.5px] text-neutral-400 italic">
          No entries yet — add them in the editor.
        </p>
      ) : null}

      {hasContent && section.kind === "text" && section.text ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-700">{section.text}</p>
      ) : null}

      {hasContent && section.kind === "skills" ? (
        <div className="mt-1.5 space-y-1">
          {(section.skillGroups ?? [])
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <p key={group.category} className="text-[11px] leading-relaxed text-neutral-800">
                <span className="font-semibold">{group.category}: </span>
                {group.items.join(", ")}
              </p>
            ))}
        </div>
      ) : null}

      {hasContent && section.kind === "entries" ? (
        <div className="mt-2 space-y-3">
          {(section.entries ?? []).map((entry) => (
            <div key={entry.id}>
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="text-[11.5px] leading-snug font-semibold text-neutral-900">
                  {entry.title}
                </h4>
                {entry.meta ? (
                  <span className="shrink-0 text-[10px] text-neutral-500">{entry.meta}</span>
                ) : null}
              </div>
              {entry.subtitle ? (
                <p className="text-[10.5px] text-neutral-600">{entry.subtitle}</p>
              ) : null}
              {entry.description ? (
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-neutral-700">
                  {entry.description}
                </p>
              ) : null}
              {entry.bullets.length > 0 ? (
                <ul className="mt-0.5 space-y-0.5">
                  {entry.bullets.map((bullet, index) => (
                    <li
                      key={`${entry.id}-${index}`}
                      className="flex gap-1.5 text-[10.5px] leading-snug text-neutral-700"
                    >
                      <span aria-hidden="true" className="text-neutral-500">
                        •
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
