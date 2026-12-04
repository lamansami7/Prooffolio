import { z } from "zod";
import {
  displayNameSchema,
  emailSchema,
  optionalDate,
  optionalText,
  optionalUrl,
  usernameSchema,
  yearSchema,
} from "@/lib/validation/common";

const projectStatus = z.enum(["planning", "in_progress", "completed", "archived"]);

export const projectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Give the project a name.")
      .max(120, "Keep the name under 120 characters."),
    shortDescription: z
      .string()
      .trim()
      .min(10, "Write a one-line summary of at least 10 characters.")
      .max(280, "Keep the summary under 280 characters."),
    description: optionalText(20000),
    category: z.string().trim().min(1, "Choose a category.").max(40),
    status: projectStatus.default("planning"),
    repoUrl: optionalUrl,
    demoUrl: optionalUrl,
    imageUrl: optionalUrl,
    startDate: optionalDate,
    completionDate: optionalDate,
    challenges: optionalText(5000),
    solutions: optionalText(5000),
    lessons: optionalText(5000),
    futureImprovements: optionalText(5000),
    isPublic: z.coerce.boolean().default(false),
    isFeatured: z.coerce.boolean().default(false),
    technologies: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  })
  .refine(
    (data) => !data.startDate || !data.completionDate || data.completionDate >= data.startDate,
    { message: "The completion date must be after the start date.", path: ["completionDate"] },
  );

export const projectImportSchema = z.object({
  repository: z
    .string()
    .trim()
    .min(1, "Choose a repository.")
    .regex(/^[\w.-]+\/[\w.-]+$/, "Repositories look like owner/name."),
  category: z.string().trim().min(1).max(40),
  isPublic: z.coerce.boolean().default(false),
});

export const evidenceSchema = z.object({
  projectId: z.uuid("Choose a project."),
  title: z.string().trim().min(2, "Give this evidence a title.").max(120),
  description: optionalText(2000),
  evidenceType: z.enum([
    "screenshot",
    "documentation",
    "test_report",
    "release",
    "demo",
    "note",
    "deployment",
  ]),
  url: optionalUrl,
  visibility: z.enum(["private", "public"]).default("private"),
  occurredOn: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const evidenceUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: optionalText(2000),
  visibility: z.enum(["private", "public"]),
});

export const technologySchema = z.object({
  name: z.string().trim().min(1, "Enter a technology name.").max(60),
  category: z.string().trim().min(1).max(40).default("Other"),
  lastUsedOn: optionalDate,
  isPublic: z.coerce.boolean().default(true),
});

export const milestoneSchema = z.object({
  projectId: z.uuid("Choose a project."),
  title: z.string().trim().min(2, "Give the milestone a title.").max(120),
  description: optionalText(2000),
  status: z.enum(["pending", "in_progress", "completed"]).default("pending"),
  dueOn: optionalDate,
  evidenceId: z.union([z.literal(""), z.uuid("Choose a valid evidence record.")]).optional(),
});

export const milestoneStatusSchema = z.object({
  status: z.enum(["pending", "in_progress", "completed"]),
});

export const profileSchema = z.object({
  displayName: displayNameSchema,
  username: usernameSchema,
  headline: optionalText(120),
  bio: optionalText(2000),
  location: optionalText(120),
  websiteUrl: optionalUrl,
});

export const portfolioSettingsSchema = z.object({
  isPublished: z.coerce.boolean().default(false),
  headline: optionalText(140),
  about: optionalText(4000),
  showAbout: z.coerce.boolean().default(true),
  showEmail: z.coerce.boolean().default(false),
  contactEmail: z
    .union([z.literal(""), emailSchema])
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  showEducation: z.coerce.boolean().default(true),
  showExperience: z.coerce.boolean().default(true),
  showCertifications: z.coerce.boolean().default(true),
  showAchievements: z.coerce.boolean().default(true),
  showSkills: z.coerce.boolean().default(true),
  showMilestones: z.coerce.boolean().default(true),
  showGithub: z.coerce.boolean().default(true),
  seoTitle: optionalText(70),
  seoDescription: optionalText(200),
});

export const resumeSchema = z.object({
  title: z.string().trim().min(1, "Give your resume a title.").max(120),
  template: z.enum(["classic", "modern", "compact"]),
  summary: optionalText(3000),
  sectionOrder: z
    .array(
      z.enum([
        "summary",
        "experience",
        "projects",
        "skills",
        "education",
        "certifications",
        "achievements",
      ]),
    )
    .max(7)
    .optional(),
  includedProjectIds: z.array(z.uuid()).max(20).optional(),
  fullName: optionalText(120),
  email: z
    .union([z.literal(""), emailSchema])
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  phone: optionalText(40),
  location: optionalText(120),
  website: optionalUrl,
  github: optionalUrl,
  linkedin: optionalUrl,
});

export const educationSchema = z
  .object({
    institution: z.string().trim().min(2, "Enter the institution.").max(160),
    degree: z.string().trim().min(2, "Enter the qualification.").max(160),
    field: optionalText(160),
    startYear: yearSchema,
    endYear: yearSchema,
    grade: optionalText(60),
    description: optionalText(2000),
    isPublic: z.coerce.boolean().default(true),
  })
  .refine((data) => !data.startYear || !data.endYear || data.endYear >= data.startYear, {
    message: "The end year must be after the start year.",
    path: ["endYear"],
  });

export const experienceSchema = z
  .object({
    company: z.string().trim().min(1, "Enter the company.").max(160),
    title: z.string().trim().min(1, "Enter the job title.").max(160),
    location: optionalText(120),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a start date."),
    endDate: optionalDate,
    isCurrent: z.coerce.boolean().default(false),
    description: optionalText(4000),
    isPublic: z.coerce.boolean().default(true),
  })
  .refine((data) => data.isCurrent || Boolean(data.endDate), {
    message: "Add an end date, or mark this as your current role.",
    path: ["endDate"],
  })
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: "The end date must be after the start date.",
    path: ["endDate"],
  });

export const certificationSchema = z.object({
  name: z.string().trim().min(1, "Enter the certification name.").max(160),
  issuer: z.string().trim().min(1, "Enter who issued it.").max(160),
  issuedOn: optionalDate,
  expiresOn: optionalDate,
  credentialUrl: optionalUrl,
  credentialId: optionalText(120),
  isPublic: z.coerce.boolean().default(true),
});

export const achievementSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(160),
  description: optionalText(2000),
  achievedOn: optionalDate,
  url: optionalUrl,
  isPublic: z.coerce.boolean().default(true),
});

export type ProjectInput = z.infer<typeof projectSchema>;
export type EvidenceInput = z.infer<typeof evidenceSchema>;
export type TechnologyInput = z.infer<typeof technologySchema>;
export type MilestoneInput = z.infer<typeof milestoneSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type PortfolioSettingsInput = z.infer<typeof portfolioSettingsSchema>;
export type ResumeInput = z.infer<typeof resumeSchema>;
export type EducationInput = z.infer<typeof educationSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type CertificationInput = z.infer<typeof certificationSchema>;
export type AchievementInput = z.infer<typeof achievementSchema>;
