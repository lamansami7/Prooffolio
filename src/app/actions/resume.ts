"use server";

import { revalidatePath } from "next/cache";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { errorMessage } from "@/lib/errors";
import { checkbox, str } from "@/lib/form";
import type { ResumeSection } from "@/lib/types";
import { fieldErrors } from "@/lib/validation/common";
import {
  achievementSchema,
  certificationSchema,
  educationSchema,
  experienceSchema,
  resumeSchema,
} from "@/lib/validation/schemas";
import { authed, logActivity } from "@/app/actions/helpers";

const SECTIONS: ResumeSection[] = [
  "summary",
  "experience",
  "projects",
  "skills",
  "education",
  "certifications",
  "achievements",
];

export async function updateResumeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = resumeSchema.safeParse({
    title: str(formData, "title"),
    template: str(formData, "template") || "classic",
    summary: str(formData, "summary"),
    sectionOrder: str(formData, "sectionOrder")
      ? str(formData, "sectionOrder")
          .split(",")
          .filter((value): value is ResumeSection => SECTIONS.includes(value as ResumeSection))
      : undefined,
    includedProjectIds: formData
      .getAll("includedProjectIds")
      .filter((value): value is string => typeof value === "string"),
    fullName: str(formData, "fullName"),
    email: str(formData, "email"),
    phone: str(formData, "phone"),
    location: str(formData, "location"),
    website: str(formData, "website"),
    github: str(formData, "github"),
    linkedin: str(formData, "linkedin"),
  });

  if (!parsed.success) {
    return errorState("Please check the resume details.", fieldErrors(parsed.error));
  }

  try {
    await store.updateResume(user.id, {
      title: parsed.data.title,
      template: parsed.data.template,
      summary: parsed.data.summary,
      ...(parsed.data.sectionOrder ? { section_order: parsed.data.sectionOrder } : {}),
      ...(parsed.data.includedProjectIds
        ? { included_project_ids: parsed.data.includedProjectIds }
        : {}),
      contact: {
        full_name: parsed.data.fullName ?? "",
        email: parsed.data.email ?? "",
        phone: parsed.data.phone ?? "",
        location: parsed.data.location ?? "",
        website: parsed.data.website ?? "",
        github: parsed.data.github ?? "",
        linkedin: parsed.data.linkedin ?? "",
      },
    });
    await logActivity(store, user.id, {
      type: "resume_updated",
      message: "Updated the resume",
    });
    revalidatePath("/dashboard/resume");
    revalidatePath("/dashboard");
    return successState("Resume saved.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not save your resume."));
  }
}

export async function createEducationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = educationSchema.safeParse({
    institution: str(formData, "institution"),
    degree: str(formData, "degree"),
    field: str(formData, "field"),
    startYear: str(formData, "startYear"),
    endYear: str(formData, "endYear"),
    grade: str(formData, "grade"),
    description: str(formData, "description"),
    isPublic: checkbox(formData, "isPublic"),
  });
  if (!parsed.success) {
    return errorState("Please check the education details.", fieldErrors(parsed.error));
  }
  try {
    await store.createEducation(user.id, {
      institution: parsed.data.institution,
      degree: parsed.data.degree,
      field: parsed.data.field,
      start_year: parsed.data.startYear,
      end_year: parsed.data.endYear,
      grade: parsed.data.grade,
      description: parsed.data.description,
      is_public: parsed.data.isPublic,
    });
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Education added.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not add that education entry."));
  }
}

export async function deleteEducationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  try {
    await store.deleteEducation(user.id, str(formData, "id"));
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Education removed.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not remove that education entry."));
  }
}

export async function createExperienceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = experienceSchema.safeParse({
    company: str(formData, "company"),
    title: str(formData, "title"),
    location: str(formData, "location"),
    startDate: str(formData, "startDate"),
    endDate: str(formData, "endDate"),
    isCurrent: checkbox(formData, "isCurrent"),
    description: str(formData, "description"),
    isPublic: checkbox(formData, "isPublic"),
  });
  if (!parsed.success) {
    return errorState("Please check the experience details.", fieldErrors(parsed.error));
  }
  try {
    await store.createExperience(user.id, {
      company: parsed.data.company,
      title: parsed.data.title,
      location: parsed.data.location,
      start_date: parsed.data.startDate,
      end_date: parsed.data.isCurrent ? null : parsed.data.endDate,
      is_current: parsed.data.isCurrent,
      description: parsed.data.description,
      is_public: parsed.data.isPublic,
    });
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Experience added.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not add that experience entry."));
  }
}

export async function deleteExperienceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  try {
    await store.deleteExperience(user.id, str(formData, "id"));
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Experience removed.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not remove that experience entry."));
  }
}

export async function createCertificationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = certificationSchema.safeParse({
    name: str(formData, "name"),
    issuer: str(formData, "issuer"),
    issuedOn: str(formData, "issuedOn"),
    expiresOn: str(formData, "expiresOn"),
    credentialUrl: str(formData, "credentialUrl"),
    credentialId: str(formData, "credentialId"),
    isPublic: checkbox(formData, "isPublic"),
  });
  if (!parsed.success) {
    return errorState("Please check the certification details.", fieldErrors(parsed.error));
  }
  try {
    await store.createCertification(user.id, {
      name: parsed.data.name,
      issuer: parsed.data.issuer,
      issued_on: parsed.data.issuedOn,
      expires_on: parsed.data.expiresOn,
      credential_url: parsed.data.credentialUrl,
      credential_id: parsed.data.credentialId,
      is_public: parsed.data.isPublic,
    });
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Certification added.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not add that certification."));
  }
}

export async function deleteCertificationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  try {
    await store.deleteCertification(user.id, str(formData, "id"));
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Certification removed.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not remove that certification."));
  }
}

export async function createAchievementAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = achievementSchema.safeParse({
    title: str(formData, "title"),
    description: str(formData, "description"),
    achievedOn: str(formData, "achievedOn"),
    url: str(formData, "url"),
    isPublic: checkbox(formData, "isPublic"),
  });
  if (!parsed.success) {
    return errorState("Please check the achievement details.", fieldErrors(parsed.error));
  }
  try {
    await store.createAchievement(user.id, {
      title: parsed.data.title,
      description: parsed.data.description,
      achieved_on: parsed.data.achievedOn,
      url: parsed.data.url,
      is_public: parsed.data.isPublic,
    });
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Achievement added.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not add that achievement."));
  }
}

export async function deleteAchievementAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  try {
    await store.deleteAchievement(user.id, str(formData, "id"));
    revalidatePath("/dashboard/resume");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Achievement removed.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not remove that achievement."));
  }
}
