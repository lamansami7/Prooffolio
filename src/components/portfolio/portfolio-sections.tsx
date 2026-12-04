import { BadgeCheck, Calendar, Paperclip, Trophy } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { MilestoneStatusBadge } from "@/components/projects/status-badge";
import type {
  Achievement,
  Certification,
  Education,
  Evidence,
  Experience,
  Milestone,
  ProjectWithCounts,
  Technology,
} from "@/lib/types";
import { cn, formatDate, formatDateRange, groupBy, percentage, safeExternalUrl } from "@/lib/utils";

/** Shared section frame: numbered heading, hairline rule, consistent rhythm. */
export function PortfolioSection({
  id,
  index,
  title,
  description,
  children,
  className,
}: {
  id: string;
  index?: string;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "border-border scroll-mt-24 border-t pt-8 first:border-t-0 first:pt-0",
        className,
      )}
    >
      <div className="mb-5 flex items-baseline gap-3">
        {index ? (
          <span className="text-fg-subtle font-mono text-[11px] tracking-widest">{index}</span>
        ) : null}
        <h2 className="text-fg text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
      </div>
      {description ? <p className="text-fg-muted mb-5 max-w-2xl text-sm">{description}</p> : null}
      {children}
    </section>
  );
}

/** Render user-authored multi-paragraph text without interpreting it as HTML. */
export function RichText({
  text,
  className,
}: {
  text: string | null | undefined;
  className?: string;
}) {
  if (!text || text.trim().length === 0) return null;
  const blocks = text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className={cn("text-fg-muted space-y-3 text-sm leading-relaxed", className)}>
      {blocks.map((block, index) => (
        <p key={index} className="whitespace-pre-line">
          {block}
        </p>
      ))}
    </div>
  );
}

export function AboutSection({ about }: { about: string | null }) {
  if (!about) return null;
  return <RichText text={about} className="max-w-2xl text-[15px]" />;
}

const SKILL_CATEGORY_ORDER = [
  "Language",
  "Frontend",
  "Backend",
  "Database",
  "Data",
  "Infrastructure",
  "Tools",
  "Other",
];

export function SkillsSection({ skills }: { skills: Technology[] }) {
  if (skills.length === 0) return null;
  const grouped = groupBy(skills, (skill) => skill.category || "Other");
  const categories = Object.keys(grouped).sort((a, b) => {
    const left = SKILL_CATEGORY_ORDER.indexOf(a);
    const right = SKILL_CATEGORY_ORDER.indexOf(b);
    if (left === -1 && right === -1) return a.localeCompare(b);
    if (left === -1) return 1;
    if (right === -1) return -1;
    return left - right;
  });

  return (
    <div className="space-y-5">
      {categories.map((category) => (
        <div key={category} className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <h3 className="text-fg-subtle pt-1 text-xs font-medium tracking-wider uppercase">
            {category}
          </h3>
          <ul className="flex flex-wrap gap-1.5">
            {grouped[category]!.map((skill) => (
              <li
                key={skill.id}
                className="border-border bg-surface text-fg-muted inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-xs"
              >
                {skill.name}
                {skill.last_used_on ? (
                  <span className="text-fg-subtle ml-2 text-[10px]">
                    used {formatDate(skill.last_used_on)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-fg-subtle max-w-xl text-[11px] leading-relaxed">
        Skills are declared by the portfolio owner and linked to the projects above. Prooffolio does
        not assign proficiency levels or verify skills independently.
      </p>
    </div>
  );
}

export function ExperienceSection({ items }: { items: Experience[] }) {
  if (items.length === 0) return null;
  return (
    <ol className="space-y-6">
      {items.map((item) => (
        <li key={item.id} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-5">
          <p className="text-fg-subtle pt-0.5 font-mono text-[11px] tracking-wider uppercase">
            {formatDateRange(item.start_date, item.is_current ? null : item.end_date)}
          </p>
          <div className="min-w-0 space-y-1.5">
            <h3 className="text-fg text-sm font-semibold">
              {item.title}
              <span className="text-fg-muted font-normal"> · {item.company}</span>
            </h3>
            {item.location ? <p className="text-fg-subtle text-xs">{item.location}</p> : null}
            <RichText text={item.description} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function EducationSection({ items }: { items: Education[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-5">
      {items.map((item) => (
        <li key={item.id} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-5">
          <p className="text-fg-subtle pt-0.5 font-mono text-[11px] tracking-wider uppercase">
            {yearRange(item.start_year, item.end_year)}
          </p>
          <div className="min-w-0 space-y-1">
            <h3 className="text-fg text-sm font-semibold">
              {item.degree}
              {item.field ? (
                <span className="text-fg-muted font-normal">, {item.field}</span>
              ) : null}
            </h3>
            <p className="text-fg-muted text-sm">{item.institution}</p>
            {item.grade ? <p className="text-fg-subtle text-xs">{item.grade}</p> : null}
            <RichText text={item.description} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CertificationsSection({ items }: { items: Certification[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => {
        const credentialUrl = safeExternalUrl(item.credential_url);
        return (
          <li key={item.id} className="border-border bg-surface rounded-lg border p-4">
            <div className="flex items-start gap-2">
              <BadgeCheck className="text-success mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="text-fg text-sm font-medium">{item.name}</h3>
                <p className="text-fg-muted text-xs">{item.issuer}</p>
                <p className="text-fg-subtle mt-1 font-mono text-[11px]">
                  {item.issued_on
                    ? `Issued ${formatDate(item.issued_on)}`
                    : "Issue date not provided"}
                  {item.expires_on ? ` · Expires ${formatDate(item.expires_on)}` : ""}
                </p>
                {credentialUrl ? (
                  <a
                    href={credentialUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-accent mt-1 inline-block text-xs underline-offset-4 hover:underline"
                  >
                    View credential
                  </a>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function AchievementsSection({ items }: { items: Achievement[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-4">
      {items.map((item) => {
        const url = safeExternalUrl(item.url);
        return (
          <li key={item.id} className="flex gap-3">
            <Trophy className="text-warning mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-fg text-sm font-medium">{item.title}</h3>
              {item.achieved_on ? (
                <p className="text-fg-subtle font-mono text-[11px]">
                  {formatDate(item.achieved_on)}
                </p>
              ) : null}
              <RichText text={item.description} />
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-accent text-xs underline-offset-4 hover:underline"
                >
                  More information
                </a>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Milestones are grouped by project. Only milestones belonging to published
 * projects reach this component — the store filters them before render.
 */
export function MilestonesSection({
  milestones,
  projects,
  evidence = [],
  username,
}: {
  milestones: Milestone[];
  projects: ProjectWithCounts[];
  /** Public evidence only; a private attachment simply renders no link. */
  evidence?: Evidence[];
  username: string;
}) {
  if (milestones.length === 0) return null;
  const grouped = groupBy(milestones, (milestone) => milestone.project_id);
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const evidenceById = new Map(evidence.map((item) => [item.id, item]));

  return (
    <div className="space-y-8">
      {Object.entries(grouped).map(([projectId, items]) => {
        const project = projectById.get(projectId);
        if (!project) return null;
        const completed = items.filter((item) => item.status === "completed").length;

        return (
          <div key={projectId} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-fg text-sm font-semibold">
                <Link href={`/u/${username}/${project.slug}`} className="hover:text-accent">
                  {project.name}
                </Link>
              </h3>
              <p className="text-fg-subtle font-mono text-[11px]">
                {completed}/{items.length} completed · {percentage(completed, items.length)}%
              </p>
            </div>
            <ol className="border-border space-y-2 border-l pl-4">
              {items.map((item) => (
                <li key={item.id} className="relative">
                  <span
                    className={cn(
                      "absolute top-2 -left-[1.32rem] size-2 rounded-full border",
                      item.status === "completed"
                        ? "border-success bg-success"
                        : item.status === "in_progress"
                          ? "border-accent bg-accent"
                          : "border-border-strong bg-canvas",
                    )}
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-fg text-sm">{item.title}</p>
                    <MilestoneStatusBadge status={item.status} />
                    {item.completed_at ? (
                      <span className="text-fg-subtle inline-flex items-center gap-1 font-mono text-[10px]">
                        <Calendar className="size-3" aria-hidden="true" />
                        {formatDate(item.completed_at)}
                      </span>
                    ) : null}
                  </div>
                  {item.description ? (
                    <p className="text-fg-muted mt-0.5 text-xs leading-relaxed">
                      {item.description}
                    </p>
                  ) : null}
                  <MilestoneEvidenceLink
                    evidence={item.evidence_id ? evidenceById.get(item.evidence_id) : undefined}
                  />
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}

/** A milestone's optional evidence, linked only when that evidence is public. */
function MilestoneEvidenceLink({ evidence }: { evidence: Evidence | undefined }) {
  if (!evidence) return null;
  const external = safeExternalUrl(evidence.url);
  return (
    <a
      href={external ?? `/api/evidence/${evidence.id}/file`}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      className="text-accent mt-1 inline-flex items-center gap-1 text-[11px] underline-offset-4 hover:underline"
    >
      <Paperclip className="size-3" aria-hidden="true" />
      {evidence.title}
    </a>
  );
}

function yearRange(start: number | null, end: number | null): string {
  if (!start && !end) return "—";
  if (start && !end) return `${start} — Present`;
  if (!start && end) return String(end);
  return `${start} — ${end}`;
}
