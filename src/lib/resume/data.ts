import "server-only";

import type { Resume, ResumeTemplate } from "@/lib/types";
import { getDataStore } from "@/services/store";
import {
  DEFAULT_SECTION_ORDER,
  buildResumeDocument,
  type ResumeDraft,
  type ResumeDocument,
  type ResumeSourceData,
} from "@/lib/resume/types";

/**
 * Server-side resume loading.
 *
 * Ownership is guaranteed by the store adapter (and by Row Level Security in
 * Supabase mode): every query is scoped to the signed-in user's id.
 */

export function toResumeDraft(resume: Resume): ResumeDraft {
  return {
    title: resume.title || "My Resume",
    template: resume.template,
    contact: {
      full_name: resume.contact?.full_name ?? "",
      email: resume.contact?.email ?? "",
      phone: resume.contact?.phone ?? "",
      location: resume.contact?.location ?? "",
      website: resume.contact?.website ?? "",
      github: resume.contact?.github ?? "",
      linkedin: resume.contact?.linkedin ?? "",
    },
    summary: resume.summary ?? "",
    sectionOrder:
      resume.section_order.length > 0 ? resume.section_order : [...DEFAULT_SECTION_ORDER],
    includedProjectIds: resume.included_project_ids ?? [],
  };
}

export function toResumeSource(input: {
  projects: Awaited<ReturnType<Awaited<ReturnType<typeof getDataStore>>["listProjects"]>>;
  skills: Awaited<ReturnType<Awaited<ReturnType<typeof getDataStore>>["listTechnologies"]>>;
  education: Awaited<ReturnType<Awaited<ReturnType<typeof getDataStore>>["listEducation"]>>;
  experience: Awaited<ReturnType<Awaited<ReturnType<typeof getDataStore>>["listExperience"]>>;
  certifications: Awaited<
    ReturnType<Awaited<ReturnType<typeof getDataStore>>["listCertifications"]>
  >;
  achievements: Awaited<ReturnType<Awaited<ReturnType<typeof getDataStore>>["listAchievements"]>>;
}): ResumeSourceData {
  return {
    projects: input.projects
      .filter((project) => project.status !== "archived")
      .map((project) => ({
        id: project.id,
        name: project.name,
        short_description: project.short_description,
        technology_names: project.technology_names,
        start_date: project.start_date,
        completion_date: project.completion_date,
      })),
    skills: input.skills.map((skill) => ({ name: skill.name, category: skill.category })),
    education: input.education,
    experience: input.experience,
    certifications: input.certifications,
    achievements: input.achievements,
  };
}

/**
 * Load everything needed to render or export a resume.
 * Returns a valid document even when the account has no content yet.
 */
export async function loadResumeDocument(
  userId: string,
  templateOverride?: ResumeTemplate,
): Promise<ResumeDocument> {
  const store = await getDataStore();
  const [resume, profile, projects, skills, education, experience, certifications, achievements] =
    await Promise.all([
      store.getResume(userId),
      store.getProfile(userId),
      store.listProjects(userId, { includeArchived: false, sort: "completion" }),
      store.listTechnologies(userId),
      store.listEducation(userId),
      store.listExperience(userId),
      store.listCertifications(userId),
      store.listAchievements(userId),
    ]);

  const draft = toResumeDraft(resume);
  if (templateOverride) draft.template = templateOverride;

  const source = toResumeSource({
    projects,
    skills,
    education,
    experience,
    certifications,
    achievements,
  });

  return buildResumeDocument(draft, source, {
    displayName: profile?.display_name,
    username: profile?.username,
  });
}
