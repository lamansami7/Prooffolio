import type {
  Achievement,
  Certification,
  Education,
  Experience,
  ResumeContact,
  ResumeSection,
  ResumeTemplate,
} from "@/lib/types";

/**
 * Resume domain types plus the pure document builder.
 *
 * The builder has no server dependencies so the editor can reuse it for the
 * live preview and the PDF route can reuse it for the exported document. It
 * never invents content: every string comes from the user's own records.
 */

export interface ResumeSkillSource {
  name: string;
  category: string;
}

export interface ResumeProjectSource {
  id: string;
  name: string;
  short_description: string;
  technology_names: string[];
  start_date: string | null;
  completion_date: string | null;
}

export interface ResumeSourceData {
  skills: ResumeSkillSource[];
  projects: ResumeProjectSource[];
  education: Education[];
  experience: Experience[];
  certifications: Certification[];
  achievements: Achievement[];
}

/** The editable state of a resume. Mirrors the stored row, camel-cased for forms. */
export interface ResumeDraft {
  title: string;
  template: ResumeTemplate;
  contact: ResumeContact;
  summary: string;
  sectionOrder: ResumeSection[];
  includedProjectIds: string[];
}

export interface ResumeEntry {
  id: string;
  title: string;
  subtitle: string | null;
  meta: string | null;
  description: string | null;
  bullets: string[];
}

export interface ResumeSkillGroup {
  category: string;
  items: string[];
}

export type ResumeSectionKind = "text" | "entries" | "skills";

export interface ResumeSectionBlock {
  key: ResumeSection;
  heading: string;
  kind: ResumeSectionKind;
  text?: string;
  entries?: ResumeEntry[];
  skillGroups?: ResumeSkillGroup[];
}

export interface ResumeDocument {
  title: string;
  template: ResumeTemplate;
  /** Candidate name, falling back to the profile name, then username. */
  name: string;
  /** Location, email, phone and links, already filtered to what the user provided. */
  contactItems: string[];
  sections: ResumeSectionBlock[];
  /** True when only contact details exist — used for a clear empty state. */
  isEmpty: boolean;
  username: string;
}

export const RESUME_SECTION_LABELS: Record<ResumeSection, string> = {
  summary: "Professional summary",
  experience: "Experience",
  projects: "Projects",
  skills: "Technical skills",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements",
};

export const RESUME_SECTIONS: ResumeSection[] = [
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
  "certifications",
  "achievements",
];

export const DEFAULT_SECTION_ORDER: ResumeSection[] = [...RESUME_SECTIONS];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const MAX_TEXT = 3000;
const MAX_DESCRIPTION = 2000;
const MAX_BULLETS = 10;

/**
 * Remove control characters that would break the PDF text engine, collapse
 * repeated whitespace and enforce a hard length cap.
 */
export function cleanResumeText(value: string | null | undefined, max = MAX_DESCRIPTION): string {
  if (!value) return "";
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function cleanLines(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-*•]\s*/, ""))
    .map((line) => cleanResumeText(line, 400))
    .filter(Boolean)
    .slice(0, MAX_BULLETS);
}

function monthYear(value: string | null | undefined): string {
  if (!value) return "";
  const match = value.match(/^(\d{4})-(\d{2})/);
  if (!match) return cleanResumeText(value, 32);
  const month = MONTHS[Number(match[2]) - 1];
  return month ? `${month} ${match[1]}` : match[1]!;
}

function dateRange(
  start: string | null | undefined,
  end: string | null | undefined,
  current: boolean,
): string {
  const startLabel = monthYear(start);
  const endLabel = current ? "Present" : monthYear(end);
  if (!startLabel && !endLabel) return "";
  if (!startLabel) return endLabel;
  if (!endLabel) return startLabel;
  return `${startLabel} – ${endLabel}`;
}

/** Display URLs without the scheme so a narrow PDF column stays readable. */
export function displayUrl(value: string | null | undefined): string {
  const cleaned = cleanResumeText(value, 300);
  if (!cleaned) return "";
  return cleaned
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

export function normaliseSectionOrder(order: ResumeSection[] | undefined): ResumeSection[] {
  const seen = new Set<ResumeSection>();
  const result: ResumeSection[] = [];
  for (const key of order ?? []) {
    if (RESUME_SECTIONS.includes(key) && !seen.has(key)) {
      seen.add(key);
      result.push(key);
    }
  }
  for (const key of RESUME_SECTIONS) {
    if (!seen.has(key)) result.push(key);
  }
  return result;
}

function buildExperience(source: ResumeSourceData): ResumeEntry[] {
  return source.experience.map((item) => ({
    id: item.id,
    title: cleanResumeText(item.title, 160),
    subtitle: [cleanResumeText(item.company, 160), cleanResumeText(item.location, 120)]
      .filter(Boolean)
      .join(" · "),
    meta: dateRange(item.start_date, item.end_date, item.is_current),
    description: null,
    bullets: cleanLines(item.description),
  }));
}

function buildProjects(draft: ResumeDraft, source: ResumeSourceData): ResumeEntry[] {
  const byId = new Map(source.projects.map((project) => [project.id, project]));
  const ordered = draft.includedProjectIds
    .map((id) => byId.get(id))
    .filter((project): project is ResumeProjectSource => Boolean(project));

  return ordered.map((project) => ({
    id: project.id,
    title: cleanResumeText(project.name, 120),
    subtitle: cleanResumeText(project.technology_names.join(", "), 200) || null,
    meta: project.completion_date
      ? `Completed ${monthYear(project.completion_date)}`
      : project.start_date
        ? `Started ${monthYear(project.start_date)}`
        : null,
    description: null,
    bullets: cleanLines(project.short_description).slice(0, 2),
  }));
}

function buildEducation(source: ResumeSourceData): ResumeEntry[] {
  return source.education.map((item) => {
    const years =
      item.start_year || item.end_year
        ? `${item.start_year ?? ""} – ${item.end_year ?? "Present"}`
        : "";
    const meta = [years, cleanResumeText(item.grade, 60)].filter(Boolean).join(" · ");
    return {
      id: item.id,
      title: [cleanResumeText(item.degree, 160), cleanResumeText(item.field, 160)]
        .filter(Boolean)
        .join(", "),
      subtitle: cleanResumeText(item.institution, 160),
      meta: meta || null,
      description: null,
      bullets: cleanLines(item.description),
    };
  });
}

function buildCertifications(source: ResumeSourceData): ResumeEntry[] {
  return source.certifications.map((item) => {
    const meta = [
      item.issued_on ? `Issued ${monthYear(item.issued_on)}` : "",
      item.expires_on ? `Expires ${monthYear(item.expires_on)}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      id: item.id,
      title: cleanResumeText(item.name, 160),
      subtitle: cleanResumeText(item.issuer, 160),
      meta: meta || null,
      description: null,
      bullets: [],
    };
  });
}

function buildAchievements(source: ResumeSourceData): ResumeEntry[] {
  return source.achievements.map((item) => ({
    id: item.id,
    title: cleanResumeText(item.title, 160),
    subtitle: null,
    meta: monthYear(item.achieved_on) || null,
    description: null,
    bullets: cleanLines(item.description),
  }));
}

function buildSkillGroups(source: ResumeSourceData): ResumeSkillGroup[] {
  const groups = new Map<string, string[]>();
  for (const skill of source.skills) {
    const name = cleanResumeText(skill.name, 60);
    if (!name) continue;
    const category = cleanResumeText(skill.category, 40) || "Other";
    groups.set(category, [...(groups.get(category) ?? []), name]);
  }
  return [...groups.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([category, items]) => ({
      category,
      items: [...new Set(items)].slice(0, 20),
    }));
}

function buildSection(
  key: ResumeSection,
  draft: ResumeDraft,
  source: ResumeSourceData,
): ResumeSectionBlock {
  const heading = RESUME_SECTION_LABELS[key];

  switch (key) {
    case "summary":
      return { key, heading, kind: "text", text: cleanResumeText(draft.summary, MAX_TEXT) };
    case "skills":
      return { key, heading, kind: "skills", skillGroups: buildSkillGroups(source) };
    case "experience":
      return { key, heading, kind: "entries", entries: buildExperience(source) };
    case "projects":
      return { key, heading, kind: "entries", entries: buildProjects(draft, source) };
    case "education":
      return { key, heading, kind: "entries", entries: buildEducation(source) };
    case "certifications":
      return { key, heading, kind: "entries", entries: buildCertifications(source) };
    case "achievements":
      return { key, heading, kind: "entries", entries: buildAchievements(source) };
    default:
      return { key, heading, kind: "entries", entries: [] };
  }
}

export function sectionHasContent(section: ResumeSectionBlock): boolean {
  if (section.kind === "text") return Boolean(section.text?.trim());
  if (section.kind === "skills") {
    return (section.skillGroups ?? []).some((group) => group.items.length > 0);
  }
  return (section.entries ?? []).length > 0;
}

/**
 * Build the resume document.
 *
 * @param draft   The user's editable resume state.
 * @param source  Their recorded experience, education, projects and skills.
 * @param options Profile fallbacks used only when the user left the name empty.
 */
export function buildResumeDocument(
  draft: ResumeDraft,
  source: ResumeSourceData,
  options: { displayName?: string | null; username?: string | null } = {},
): ResumeDocument {
  const order = normaliseSectionOrder(draft.sectionOrder);
  const sections = order.map((key) => buildSection(key, draft, source));

  const name =
    cleanResumeText(draft.contact.full_name, 120) ||
    cleanResumeText(options.displayName ?? "", 120) ||
    cleanResumeText(options.username ?? "", 60) ||
    "Your name";

  const contactItems = [
    cleanResumeText(draft.contact.location, 120),
    cleanResumeText(draft.contact.email, 200),
    cleanResumeText(draft.contact.phone, 40),
    displayUrl(draft.contact.website),
    displayUrl(draft.contact.github),
    displayUrl(draft.contact.linkedin),
  ].filter(Boolean);

  return {
    title: cleanResumeText(draft.title, 120) || "Resume",
    template: draft.template,
    name,
    contactItems,
    sections,
    isEmpty: sections.every((section) => !sectionHasContent(section)),
    username: cleanResumeText(options.username ?? "", 60),
  };
}
