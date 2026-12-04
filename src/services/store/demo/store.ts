import { randomUUID } from "node:crypto";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import type {
  Achievement,
  ActivityType,
  AnalyticsEvent,
  AnalyticsEventType,
  AnalyticsSummary,
  Certification,
  DashboardStats,
  Education,
  Evidence,
  EvidenceInput,
  Experience,
  GithubConnection,
  Milestone,
  MilestoneInput,
  PortfolioSettings,
  Profile,
  Project,
  ProjectInput,
  ProjectPatch,
  ProjectStatus,
  ProjectWithCounts,
  PublicPortfolio,
  PublicPortfolioCard,
  Resume,
  ResumePatch,
  Technology,
  TechnologyInput,
} from "@/lib/types";
import { analyticsRetentionDays } from "@/lib/env";
import { slugify, unique } from "@/lib/utils";
import type {
  ActivityFilter,
  DataStore,
  EvidenceFilter,
  ExploreQuery,
  ProjectFilter,
  StoredFile,
  TechnologyWithUsage,
} from "@/services/store/types";
import { getDemoDatabase, type DemoDB } from "@/services/store/demo/database";

const now = () => new Date().toISOString();
const PUBLIC_STATUSES: ProjectStatus[] = ["planning", "in_progress", "completed"];

function assertOwned<T extends { user_id: string }>(
  row: T | undefined,
  userId: string,
  label: string,
): T {
  if (!row || row.user_id !== userId) throw new NotFoundError(`${label} not found.`);
  return row;
}

/**
 * In-memory adapter.
 *
 * It implements the exact same contract as the Supabase adapter, including the
 * ownership filters, so the UI, the server actions and the tests exercise the
 * same code paths either way. It is explicitly labelled as demo mode in the UI.
 */
export class DemoStore implements DataStore {
  readonly kind = "demo" as const;

  constructor(private readonly db: DemoDB) {}

  // --- profiles -----------------------------------------------------------
  async getProfile(userId: string): Promise<Profile | null> {
    return this.db.profiles.find((row) => row.user_id === userId) ?? null;
  }

  async getProfileByUsername(username: string): Promise<Profile | null> {
    const target = username.toLowerCase();
    return this.db.profiles.find((row) => row.username.toLowerCase() === target) ?? null;
  }

  async createProfile(input: {
    user_id: string;
    username: string;
    display_name: string;
    avatar_url?: string | null;
  }): Promise<Profile> {
    const username = input.username.toLowerCase();
    if (await this.usernameTaken(username))
      throw new ConflictError("That username is already taken.");
    const timestamp = now();
    const row: Profile = {
      id: input.user_id,
      user_id: input.user_id,
      username,
      display_name: input.display_name,
      headline: null,
      bio: null,
      location: null,
      website_url: null,
      avatar_url: input.avatar_url ?? null,
      is_demo: false,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.db.profiles.push(row);
    return row;
  }

  async updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile> {
    const row = assertOwned(
      this.db.profiles.find((item) => item.user_id === userId),
      userId,
      "Profile",
    );
    if (patch.username && patch.username.toLowerCase() !== row.username) {
      const username = patch.username.toLowerCase();
      if (await this.usernameTaken(username, userId))
        throw new ConflictError("That username is already taken.");
      row.username = username;
    }
    Object.assign(row, {
      display_name: patch.display_name ?? row.display_name,
      headline: patch.headline === undefined ? row.headline : patch.headline,
      bio: patch.bio === undefined ? row.bio : patch.bio,
      location: patch.location === undefined ? row.location : patch.location,
      website_url: patch.website_url === undefined ? row.website_url : patch.website_url,
      avatar_url: patch.avatar_url === undefined ? row.avatar_url : patch.avatar_url,
      updated_at: now(),
    });
    return row;
  }

  async usernameTaken(username: string, exceptUserId?: string): Promise<boolean> {
    const target = username.toLowerCase();
    return this.db.profiles.some(
      (row) => row.username.toLowerCase() === target && row.user_id !== exceptUserId,
    );
  }

  // --- portfolio settings ------------------------------------------------
  async getPortfolioSettings(userId: string): Promise<PortfolioSettings> {
    const existing = this.db.portfolio_settings.find((row) => row.user_id === userId);
    if (existing) return existing;
    const created = this.makeSettings(userId);
    this.db.portfolio_settings.push(created);
    return created;
  }

  async updatePortfolioSettings(
    userId: string,
    patch: Partial<PortfolioSettings>,
  ): Promise<PortfolioSettings> {
    const row = await this.getPortfolioSettings(userId);
    Object.assign(row, patch, { user_id: userId, id: row.id, updated_at: now() });
    // `published_at` records the first time the portfolio went live so the UI
    // can show "published since"; it is not cleared on unpublish.
    if (patch.is_published === true && !row.published_at) row.published_at = now();
    return row;
  }

  // --- projects ----------------------------------------------------------
  async listProjects(userId: string, filter: ProjectFilter = {}): Promise<ProjectWithCounts[]> {
    let rows = this.db.projects.filter((row) => row.user_id === userId);

    const status = filter.status ?? "all";
    if (status !== "all") {
      rows = rows.filter((row) => row.status === status);
    } else if (!filter.includeArchived) {
      rows = rows.filter((row) => row.archived_at === null && row.status !== "archived");
    }

    if (filter.visibility === "public") rows = rows.filter((row) => row.is_public);
    if (filter.visibility === "private") rows = rows.filter((row) => !row.is_public);
    if (filter.category) rows = rows.filter((row) => row.category === filter.category);

    if (filter.technology) {
      const names = new Set(this.technologyNamesFor(userId).entries());
      const matching = new Set<string>();
      for (const [projectId, list] of names) {
        if (list.some((name) => name.toLowerCase() === filter.technology!.toLowerCase())) {
          matching.add(projectId);
        }
      }
      rows = rows.filter((row) => matching.has(row.id));
    }

    if (filter.search) {
      const needle = filter.search.trim().toLowerCase();
      rows = rows.filter((row) =>
        [row.name, row.short_description, row.description, row.category]
          .join(" ")
          .toLowerCase()
          .includes(needle),
      );
    }

    const sorted = [...rows].sort((a, b) => {
      switch (filter.sort ?? "updated") {
        case "name":
          return a.name.localeCompare(b.name);
        case "recent":
          return b.created_at.localeCompare(a.created_at);
        case "completion":
          return (b.completion_date ?? "").localeCompare(a.completion_date ?? "");
        case "status":
          return a.status.localeCompare(b.status) || b.updated_at.localeCompare(a.updated_at);
        default:
          return b.updated_at.localeCompare(a.updated_at);
      }
    });

    const limited = filter.limit ? sorted.slice(0, filter.limit) : sorted;
    return limited.map((row) => this.withCounts(row));
  }

  async getProject(userId: string, id: string): Promise<ProjectWithCounts | null> {
    const row = this.db.projects.find((item) => item.id === id && item.user_id === userId);
    return row ? this.withCounts(row) : null;
  }

  async createProject(userId: string, input: ProjectInput): Promise<Project> {
    const timestamp = now();
    const row: Project = {
      id: randomUUID(),
      user_id: userId,
      name: input.name,
      slug: this.uniqueProjectSlug(userId, slugify(input.name) || "project"),
      short_description: input.short_description,
      description: input.description ?? "",
      category: input.category,
      status: input.status ?? "planning",
      repo_url: input.repo_url ?? null,
      repo_full_name: input.repo_url ? repoFullName(input.repo_url) : null,
      demo_url: input.demo_url ?? null,
      image_url: input.image_url ?? null,
      start_date: input.start_date ?? null,
      completion_date: input.completion_date ?? null,
      challenges: input.challenges ?? null,
      solutions: input.solutions ?? null,
      lessons: input.lessons ?? null,
      future_improvements: input.future_improvements ?? null,
      is_public: input.is_public ?? false,
      is_featured: input.is_featured ?? false,
      source: input.source ?? "manual",
      github_meta: input.github_meta ?? null,
      github_synced_at: input.github_meta ? timestamp : null,
      archived_at: input.status === "archived" ? timestamp : null,
      sort_order: this.db.projects.filter((item) => item.user_id === userId).length + 1,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.db.projects.push(row);
    if (input.technologies?.length) {
      await this.setProjectTechnologies(userId, row.id, input.technologies);
    }
    return row;
  }

  async updateProject(userId: string, id: string, patch: ProjectPatch): Promise<Project> {
    const row = assertOwned(
      this.db.projects.find((item) => item.id === id),
      userId,
      "Project",
    );

    if (patch.name && patch.name !== row.name) {
      row.name = patch.name;
      row.slug = this.uniqueProjectSlug(userId, slugify(patch.name) || row.slug, row.id);
    }
    if (patch.repo_url !== undefined) {
      row.repo_url = patch.repo_url;
      row.repo_full_name = patch.repo_url ? repoFullName(patch.repo_url) : null;
    }
    if (patch.status !== undefined && patch.status !== row.status) {
      row.status = patch.status;
      if (patch.status === "archived") row.archived_at = now();
      else row.archived_at = null;
    }
    if (patch.archived_at !== undefined) row.archived_at = patch.archived_at;
    if (patch.archived_from_status !== undefined) {
      row.archived_from_status = patch.archived_from_status;
    }

    const assignable = [
      "short_description",
      "description",
      "category",
      "demo_url",
      "image_url",
      "start_date",
      "completion_date",
      "challenges",
      "solutions",
      "lessons",
      "future_improvements",
      "is_public",
      "is_featured",
      "github_meta",
    ] as const;

    for (const key of assignable) {
      if (patch[key] !== undefined) {
        (row as unknown as Record<string, unknown>)[key] = patch[key];
      }
    }
    if (patch.github_meta !== undefined) row.github_synced_at = now();
    row.updated_at = now();

    if (patch.technologies) {
      await this.setProjectTechnologies(userId, row.id, patch.technologies);
    }
    return row;
  }

  async deleteProject(userId: string, id: string): Promise<void> {
    const index = this.db.projects.findIndex((item) => item.id === id && item.user_id === userId);
    if (index === -1) throw new NotFoundError("Project not found.");

    const evidenceRows = this.db.evidence.filter((row) => row.project_id === id);
    for (const evidenceRow of evidenceRows) {
      if (evidenceRow.file_path) this.db.files.delete(evidenceRow.file_path);
    }

    this.db.projects.splice(index, 1);
    this.db.project_technologies = this.db.project_technologies.filter(
      (row) => row.project_id !== id,
    );
    this.db.evidence = this.db.evidence.filter((row) => row.project_id !== id);
    this.db.milestones = this.db.milestones.filter((row) => row.project_id !== id);
    this.db.activity_events = this.db.activity_events.filter((row) => row.project_id !== id);
    this.db.analytics_events = this.db.analytics_events.map((row) =>
      row.project_id === id ? { ...row, project_id: null } : row,
    );
  }

  async countProjects(userId: string) {
    const rows = this.db.projects.filter((row) => row.user_id === userId);
    return {
      total: rows.length,
      published: rows.filter((row) => row.is_public && row.status !== "archived").length,
      archived: rows.filter((row) => row.status === "archived" || row.archived_at !== null).length,
    };
  }

  // --- technologies ------------------------------------------------------
  async listTechnologies(userId: string): Promise<TechnologyWithUsage[]> {
    const usage = this.technologyNamesFor(userId);
    return this.db.technologies
      .filter((row) => row.user_id === userId)
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
      .map((row) => {
        const projects = this.db.projects.filter(
          (project) => project.user_id === userId && usage.get(project.id)?.includes(row.name),
        );
        return {
          ...row,
          project_count: projects.length,
          project_names: projects.map((project) => project.name),
        };
      });
  }

  async createTechnology(userId: string, input: TechnologyInput): Promise<Technology> {
    const name = input.name.trim();
    const existing = this.db.technologies.find(
      (row) => row.user_id === userId && row.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) throw new ConflictError(`“${name}” is already in your skills.`);

    const row: Technology = {
      id: randomUUID(),
      user_id: userId,
      name,
      category: input.category ?? "Other",
      last_used_on: input.last_used_on ?? null,
      is_public: input.is_public ?? true,
      sort_order: this.db.technologies.filter((item) => item.user_id === userId).length + 1,
      created_at: now(),
      updated_at: now(),
    };
    this.db.technologies.push(row);
    return row;
  }

  async updateTechnology(
    userId: string,
    id: string,
    patch: Partial<TechnologyInput>,
  ): Promise<Technology> {
    const row = assertOwned(
      this.db.technologies.find((item) => item.id === id),
      userId,
      "Skill",
    );
    if (patch.name && patch.name.toLowerCase() !== row.name.toLowerCase()) {
      const taken = this.db.technologies.some(
        (item) =>
          item.user_id === userId &&
          item.id !== id &&
          item.name.toLowerCase() === patch.name!.toLowerCase(),
      );
      if (taken) throw new ConflictError(`“${patch.name}” is already in your skills.`);
      row.name = patch.name;
    }
    if (patch.category !== undefined) row.category = patch.category;
    if (patch.last_used_on !== undefined) row.last_used_on = patch.last_used_on;
    if (patch.is_public !== undefined) row.is_public = patch.is_public;
    row.updated_at = now();
    return row;
  }

  async deleteTechnology(userId: string, id: string): Promise<void> {
    const index = this.db.technologies.findIndex(
      (item) => item.id === id && item.user_id === userId,
    );
    if (index === -1) throw new NotFoundError("Skill not found.");
    this.db.technologies.splice(index, 1);
    this.db.project_technologies = this.db.project_technologies.filter(
      (row) => row.technology_id !== id,
    );
  }

  async setProjectTechnologies(userId: string, projectId: string, names: string[]): Promise<void> {
    assertOwned(
      this.db.projects.find((item) => item.id === projectId),
      userId,
      "Project",
    );
    this.db.project_technologies = this.db.project_technologies.filter(
      (row) => !(row.project_id === projectId && row.user_id === userId),
    );

    for (const rawName of unique(names.map((name) => name.trim()).filter(Boolean))) {
      let technology = this.db.technologies.find(
        (row) => row.user_id === userId && row.name.toLowerCase() === rawName.toLowerCase(),
      );
      if (!technology) {
        technology = await this.createTechnology(userId, { name: rawName });
      }
      this.db.project_technologies.push({
        id: randomUUID(),
        user_id: userId,
        project_id: projectId,
        technology_id: technology.id,
      });
    }
  }

  async getProjectTechnologies(userId: string, projectId: string): Promise<Technology[]> {
    const ids = this.db.project_technologies
      .filter((row) => row.project_id === projectId && row.user_id === userId)
      .map((row) => row.technology_id);
    return this.db.technologies.filter((row) => ids.includes(row.id));
  }

  // --- evidence ----------------------------------------------------------
  async listEvidence(userId: string, filter: EvidenceFilter = {}): Promise<Evidence[]> {
    let rows = this.db.evidence.filter((row) => row.user_id === userId);
    if (filter.projectId) rows = rows.filter((row) => row.project_id === filter.projectId);
    if (filter.type) rows = rows.filter((row) => row.evidence_type === filter.type);
    if (filter.visibility) rows = rows.filter((row) => row.visibility === filter.visibility);
    if (filter.search) {
      const needle = filter.search.toLowerCase();
      rows = rows.filter((row) =>
        `${row.title} ${row.description ?? ""}`.toLowerCase().includes(needle),
      );
    }
    const sorted = rows.sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));
    return filter.limit ? sorted.slice(0, filter.limit) : sorted;
  }

  async getEvidence(userId: string, id: string): Promise<Evidence | null> {
    return this.db.evidence.find((row) => row.id === id && row.user_id === userId) ?? null;
  }

  async getEvidenceForAccess(
    evidenceId: string,
    viewerId: string | null,
  ): Promise<Evidence | null> {
    const row = this.db.evidence.find((item) => item.id === evidenceId);
    if (!row) return null;
    if (viewerId && row.user_id === viewerId) return row;
    if (row.visibility !== "public") return null;

    const project = this.db.projects.find((item) => item.id === row.project_id);
    if (!project) return null;
    const settings = this.db.portfolio_settings.find((item) => item.user_id === row.user_id);
    const visible =
      project.is_public &&
      project.archived_at === null &&
      PUBLIC_STATUSES.includes(project.status) &&
      settings?.is_published === true;
    return visible ? row : null;
  }

  async createEvidence(userId: string, input: EvidenceInput): Promise<Evidence> {
    assertOwned(
      this.db.projects.find((item) => item.id === input.project_id),
      userId,
      "Project",
    );
    const row: Evidence = {
      id: randomUUID(),
      user_id: userId,
      project_id: input.project_id,
      title: input.title,
      description: input.description ?? null,
      evidence_type: input.evidence_type,
      url: input.url ?? null,
      file_path: input.file_path ?? null,
      file_name: input.file_name ?? null,
      file_size: input.file_size ?? null,
      mime_type: input.mime_type ?? null,
      occurred_on: input.occurred_on ?? new Date().toISOString().slice(0, 10),
      visibility: input.visibility ?? "private",
      origin: input.origin ?? "user",
      link_verified_at: null,
      created_at: now(),
      updated_at: now(),
    };
    this.db.evidence.push(row);
    return row;
  }

  async updateEvidence(
    userId: string,
    id: string,
    patch: Partial<EvidenceInput>,
  ): Promise<Evidence> {
    const row = assertOwned(
      this.db.evidence.find((item) => item.id === id),
      userId,
      "Evidence",
    );
    if (patch.project_id && patch.project_id !== row.project_id) {
      assertOwned(
        this.db.projects.find((item) => item.id === patch.project_id),
        userId,
        "Project",
      );
      row.project_id = patch.project_id;
    }
    const assignable = [
      "title",
      "description",
      "evidence_type",
      "url",
      "file_path",
      "file_name",
      "file_size",
      "mime_type",
      "occurred_on",
      "visibility",
    ] as const;
    for (const key of assignable) {
      if (patch[key] !== undefined) {
        (row as unknown as Record<string, unknown>)[key] = patch[key];
      }
    }
    row.updated_at = now();
    return row;
  }

  async deleteEvidence(userId: string, id: string): Promise<void> {
    const index = this.db.evidence.findIndex((row) => row.id === id && row.user_id === userId);
    if (index === -1) throw new NotFoundError("Evidence not found.");
    const [removed] = this.db.evidence.splice(index, 1);
    if (removed?.file_path) this.db.files.delete(removed.file_path);
    for (const milestone of this.db.milestones) {
      if (milestone.evidence_id === id) milestone.evidence_id = null;
    }
  }

  async countEvidence(userId: string): Promise<number> {
    return this.db.evidence.filter((row) => row.user_id === userId).length;
  }

  async saveFile(
    userId: string,
    file: { name: string; mimeType: string; bytes: Uint8Array },
  ): Promise<string> {
    const extension = file.name.includes(".") ? file.name.split(".").pop() : "bin";
    const path = `${userId}/${randomUUID()}.${extension}`;
    if (file.bytes.byteLength > 10 * 1024 * 1024) {
      throw new ValidationError("Files must be 10 MB or smaller.");
    }
    const stored: StoredFile = {
      name: file.name,
      mimeType: file.mimeType,
      size: file.bytes.byteLength,
      bytes: file.bytes,
      ownerId: userId,
    };
    this.db.files.set(path, stored);
    return path;
  }

  async readFile(userId: string, path: string): Promise<StoredFile | null> {
    const file = this.db.files.get(path);
    if (!file) return null;
    if (file.ownerId !== userId) return null;
    return file;
  }

  async deleteFile(userId: string, path: string): Promise<void> {
    const file = this.db.files.get(path);
    if (file && file.ownerId === userId) this.db.files.delete(path);
  }

  // --- milestones --------------------------------------------------------
  async listMilestones(userId: string, projectId?: string): Promise<Milestone[]> {
    return this.db.milestones
      .filter((row) => row.user_id === userId && (!projectId || row.project_id === projectId))
      .sort(
        (a, b) =>
          a.project_id.localeCompare(b.project_id) ||
          a.position - b.position ||
          a.created_at.localeCompare(b.created_at),
      );
  }

  async createMilestone(userId: string, input: MilestoneInput): Promise<Milestone> {
    assertOwned(
      this.db.projects.find((item) => item.id === input.project_id),
      userId,
      "Project",
    );
    const siblings = this.db.milestones.filter((row) => row.project_id === input.project_id);
    const status = input.status ?? "pending";
    const row: Milestone = {
      id: randomUUID(),
      user_id: userId,
      project_id: input.project_id,
      title: input.title,
      description: input.description ?? null,
      status,
      completed_at: status === "completed" ? now() : null,
      due_on: input.due_on ?? null,
      position: siblings.length + 1,
      evidence_id: input.evidence_id ?? null,
      created_at: now(),
      updated_at: now(),
    };
    this.db.milestones.push(row);
    return row;
  }

  async updateMilestone(
    userId: string,
    id: string,
    patch: Partial<MilestoneInput>,
  ): Promise<Milestone> {
    const row = assertOwned(
      this.db.milestones.find((item) => item.id === id),
      userId,
      "Milestone",
    );
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.due_on !== undefined) row.due_on = patch.due_on;
    if (patch.evidence_id !== undefined) row.evidence_id = patch.evidence_id;
    if (patch.status !== undefined && patch.status !== row.status) {
      row.status = patch.status;
      row.completed_at = patch.status === "completed" ? now() : null;
    }
    row.updated_at = now();
    return row;
  }

  async deleteMilestone(userId: string, id: string): Promise<void> {
    const index = this.db.milestones.findIndex((row) => row.id === id && row.user_id === userId);
    if (index === -1) throw new NotFoundError("Milestone not found.");
    this.db.milestones.splice(index, 1);
  }

  // --- resume ------------------------------------------------------------
  async getResume(userId: string): Promise<Resume> {
    const existing =
      this.db.resumes.find((row) => row.user_id === userId && row.is_default) ??
      this.db.resumes.find((row) => row.user_id === userId);
    if (existing) return existing;

    const profile = await this.getProfile(userId);
    const row: Resume = {
      id: randomUUID(),
      user_id: userId,
      title: "My Resume",
      template: "classic",
      contact: {
        full_name: profile?.display_name ?? "",
        email: "",
        phone: "",
        location: profile?.location ?? "",
        website: profile?.website_url ?? "",
        github: "",
        linkedin: "",
      },
      summary: null,
      section_order: [
        "summary",
        "experience",
        "projects",
        "skills",
        "education",
        "certifications",
        "achievements",
      ],
      included_project_ids: [],
      is_default: true,
      created_at: now(),
      updated_at: now(),
    };
    this.db.resumes.push(row);
    return row;
  }

  async updateResume(userId: string, patch: ResumePatch): Promise<Resume> {
    const row = await this.getResume(userId);
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.template !== undefined) row.template = patch.template;
    if (patch.summary !== undefined) row.summary = patch.summary;
    if (patch.section_order !== undefined) row.section_order = patch.section_order;
    if (patch.included_project_ids !== undefined)
      row.included_project_ids = patch.included_project_ids;
    if (patch.contact !== undefined) row.contact = { ...row.contact, ...patch.contact };
    row.updated_at = now();
    return row;
  }

  async listEducation(userId: string): Promise<Education[]> {
    return this.db.education
      .filter((row) => row.user_id === userId)
      .sort((a, b) => a.position - b.position || (b.end_year ?? 0) - (a.end_year ?? 0));
  }

  async createEducation(
    userId: string,
    input: Omit<Education, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Education> {
    const row: Education = {
      ...input,
      id: randomUUID(),
      user_id: userId,
      position: this.db.education.filter((item) => item.user_id === userId).length + 1,
      created_at: now(),
      updated_at: now(),
    };
    this.db.education.push(row);
    return row;
  }

  async updateEducation(userId: string, id: string, patch: Partial<Education>): Promise<Education> {
    const row = assertOwned(
      this.db.education.find((item) => item.id === id),
      userId,
      "Education entry",
    );
    Object.assign(row, patch, { user_id: userId, id: row.id, updated_at: now() });
    return row;
  }

  async deleteEducation(userId: string, id: string): Promise<void> {
    this.db.education = this.removeOwned(this.db.education, userId, id, "Education entry");
  }

  async listExperience(userId: string): Promise<Experience[]> {
    return this.db.experience
      .filter((row) => row.user_id === userId)
      .sort((a, b) => a.position - b.position || b.start_date.localeCompare(a.start_date));
  }

  async createExperience(
    userId: string,
    input: Omit<Experience, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Experience> {
    const row: Experience = {
      ...input,
      id: randomUUID(),
      user_id: userId,
      position: this.db.experience.filter((item) => item.user_id === userId).length + 1,
      created_at: now(),
      updated_at: now(),
    };
    this.db.experience.push(row);
    return row;
  }

  async updateExperience(
    userId: string,
    id: string,
    patch: Partial<Experience>,
  ): Promise<Experience> {
    const row = assertOwned(
      this.db.experience.find((item) => item.id === id),
      userId,
      "Experience entry",
    );
    Object.assign(row, patch, { user_id: userId, id: row.id, updated_at: now() });
    return row;
  }

  async deleteExperience(userId: string, id: string): Promise<void> {
    this.db.experience = this.removeOwned(this.db.experience, userId, id, "Experience entry");
  }

  async listCertifications(userId: string): Promise<Certification[]> {
    return this.db.certifications
      .filter((row) => row.user_id === userId)
      .sort((a, b) => a.position - b.position);
  }

  async createCertification(
    userId: string,
    input: Omit<Certification, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Certification> {
    const row: Certification = {
      ...input,
      id: randomUUID(),
      user_id: userId,
      position: this.db.certifications.filter((item) => item.user_id === userId).length + 1,
      created_at: now(),
      updated_at: now(),
    };
    this.db.certifications.push(row);
    return row;
  }

  async updateCertification(
    userId: string,
    id: string,
    patch: Partial<Certification>,
  ): Promise<Certification> {
    const row = assertOwned(
      this.db.certifications.find((item) => item.id === id),
      userId,
      "Certification",
    );
    Object.assign(row, patch, { user_id: userId, id: row.id, updated_at: now() });
    return row;
  }

  async deleteCertification(userId: string, id: string): Promise<void> {
    this.db.certifications = this.removeOwned(this.db.certifications, userId, id, "Certification");
  }

  async listAchievements(userId: string): Promise<Achievement[]> {
    return this.db.achievements
      .filter((row) => row.user_id === userId)
      .sort((a, b) => a.position - b.position);
  }

  async createAchievement(
    userId: string,
    input: Omit<Achievement, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Achievement> {
    const row: Achievement = {
      ...input,
      id: randomUUID(),
      user_id: userId,
      position: this.db.achievements.filter((item) => item.user_id === userId).length + 1,
      created_at: now(),
      updated_at: now(),
    };
    this.db.achievements.push(row);
    return row;
  }

  async updateAchievement(
    userId: string,
    id: string,
    patch: Partial<Achievement>,
  ): Promise<Achievement> {
    const row = assertOwned(
      this.db.achievements.find((item) => item.id === id),
      userId,
      "Achievement",
    );
    Object.assign(row, patch, { user_id: userId, id: row.id, updated_at: now() });
    return row;
  }

  async deleteAchievement(userId: string, id: string): Promise<void> {
    this.db.achievements = this.removeOwned(this.db.achievements, userId, id, "Achievement");
  }

  // --- github ------------------------------------------------------------
  async getGithubConnection(userId: string): Promise<GithubConnection | null> {
    return this.db.github_connections.find((row) => row.user_id === userId) ?? null;
  }

  async saveGithubConnection(
    userId: string,
    input: Omit<
      GithubConnection,
      "id" | "user_id" | "connected_at" | "last_synced_at" | "revoked_at"
    >,
  ): Promise<GithubConnection> {
    const existing = this.db.github_connections.find((row) => row.user_id === userId);
    if (existing) {
      Object.assign(existing, input, { last_synced_at: now() });
      return existing;
    }
    const row: GithubConnection = {
      ...input,
      id: randomUUID(),
      user_id: userId,
      connected_at: now(),
      last_synced_at: now(),
      revoked_at: null,
    };
    this.db.github_connections.push(row);
    return row;
  }

  async touchGithubConnection(
    userId: string,
    patch: { last_synced_at?: string; scopes?: string },
  ): Promise<void> {
    const row = this.db.github_connections.find((item) => item.user_id === userId);
    if (!row) return;
    if (patch.last_synced_at) row.last_synced_at = patch.last_synced_at;
    if (patch.scopes) row.scopes = patch.scopes;
  }

  async deleteGithubConnection(userId: string): Promise<void> {
    this.db.github_connections = this.db.github_connections.filter((row) => row.user_id !== userId);
  }

  // --- activity ----------------------------------------------------------
  async listActivity(userId: string, filter: ActivityFilter = {}) {
    let rows = this.db.activity_events.filter((row) => row.user_id === userId);
    if (filter.projectId) rows = rows.filter((row) => row.project_id === filter.projectId);
    if (filter.type) rows = rows.filter((row) => row.type === filter.type);
    if (filter.since) rows = rows.filter((row) => row.created_at >= filter.since!);
    rows = rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return filter.limit ? rows.slice(0, filter.limit) : rows;
  }

  async recordActivity(
    userId: string,
    input: {
      type: ActivityType;
      message: string;
      projectId?: string | null;
      metadata?: Record<string, unknown>;
    },
  ) {
    const row = {
      id: randomUUID(),
      user_id: userId,
      project_id: input.projectId ?? null,
      type: input.type,
      message: input.message,
      metadata: input.metadata ?? {},
      created_at: now(),
    };
    this.db.activity_events.push(row);
    return row;
  }

  // --- analytics ---------------------------------------------------------
  async recordAnalyticsEvent(input: {
    ownerId: string;
    projectId?: string | null;
    type: AnalyticsEventType;
    path: string;
    referrerHost?: string | null;
    visitorHash?: string | null;
  }): Promise<void> {
    const row: AnalyticsEvent = {
      id: randomUUID(),
      owner_id: input.ownerId,
      event_type: input.type,
      project_id: input.projectId ?? null,
      path: input.path.slice(0, 300),
      referrer_host: input.referrerHost ?? null,
      visitor_hash: input.visitorHash ?? null,
      created_at: now(),
    };
    this.db.analytics_events.push(row);
  }

  async getAnalytics(userId: string, rangeDays: number): Promise<AnalyticsSummary> {
    const events = this.db.analytics_events.filter((row) => row.owner_id === userId);
    const cutoff = Date.now() - rangeDays * 86_400_000;
    const ranged = events.filter((row) => new Date(row.created_at).getTime() >= cutoff);

    const daily: AnalyticsSummary["daily"] = [];
    for (let index = rangeDays - 1; index >= 0; index -= 1) {
      const day = new Date(Date.now() - index * 86_400_000).toISOString().slice(0, 10);
      daily.push({
        date: day,
        portfolio: ranged.filter(
          (row) => row.event_type === "portfolio_view" && row.created_at.slice(0, 10) === day,
        ).length,
        project: ranged.filter(
          (row) => row.event_type === "project_view" && row.created_at.slice(0, 10) === day,
        ).length,
      });
    }

    const projectViews = new Map<string, number>();
    for (const row of ranged) {
      if (row.event_type === "project_view" && row.project_id) {
        projectViews.set(row.project_id, (projectViews.get(row.project_id) ?? 0) + 1);
      }
    }

    const referrers = new Map<string, number>();
    for (const row of ranged) {
      const host = row.referrer_host ?? "Direct";
      referrers.set(host, (referrers.get(host) ?? 0) + 1);
    }

    return {
      rangeDays,
      portfolioViews: ranged.filter((row) => row.event_type === "portfolio_view").length,
      projectViews: ranged.filter((row) => row.event_type === "project_view").length,
      uniqueVisitors: unique(ranged.map((row) => row.visitor_hash).filter(Boolean) as string[])
        .length,
      daily,
      topProjects: [...projectViews.entries()]
        .map(([project_id, views]) => ({
          project_id,
          name: this.db.projects.find((row) => row.id === project_id)?.name ?? "Deleted project",
          views,
        }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 5),
      referrers: [...referrers.entries()]
        .map(([host, views]) => ({ host, views }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 6),
      firstRecordedAt:
        events.length > 0
          ? events.map((row) => row.created_at).sort((a, b) => a.localeCompare(b))[0]!
          : null,
      retentionDays: analyticsRetentionDays,
    };
  }

  // --- aggregations ------------------------------------------------------
  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const projects = this.db.projects.filter((row) => row.user_id === userId);
    const milestones = this.db.milestones.filter((row) => row.user_id === userId);
    const analytics = this.db.analytics_events.filter((row) => row.owner_id === userId);
    const technologies = this.db.technologies.filter((row) => row.user_id === userId);

    return {
      projectTotal: projects.length,
      projectPublished: projects.filter((row) => row.is_public && row.status !== "archived").length,
      projectArchived: projects.filter((row) => row.status === "archived").length,
      technologiesUsed: technologies.length,
      milestonesCompleted: milestones.filter((row) => row.status === "completed").length,
      milestonesTotal: milestones.length,
      evidenceTotal: this.db.evidence.filter((row) => row.user_id === userId).length,
      portfolioViews: analytics.filter((row) => row.event_type === "portfolio_view").length,
      projectViews: analytics.filter((row) => row.event_type === "project_view").length,
      resumeCount: this.db.resumes.filter((row) => row.user_id === userId).length,
    };
  }

  // --- public reads ------------------------------------------------------
  async getPublicPortfolio(username: string): Promise<PublicPortfolio | null> {
    const profile = await this.getProfileByUsername(username);
    if (!profile) return null;
    const settings = this.db.portfolio_settings.find((row) => row.user_id === profile.user_id);
    if (!settings?.is_published) return null;

    const projects = this.db.projects
      .filter(
        (row) =>
          row.user_id === profile.user_id &&
          row.is_public &&
          row.archived_at === null &&
          PUBLIC_STATUSES.includes(row.status),
      )
      .sort(
        (a, b) =>
          Number(b.is_featured) - Number(a.is_featured) || b.updated_at.localeCompare(a.updated_at),
      );

    const publicIds = new Set(projects.map((row) => row.id));
    const evidenceRows = this.db.evidence.filter(
      (row) =>
        row.user_id === profile.user_id &&
        row.visibility === "public" &&
        publicIds.has(row.project_id),
    );

    return {
      profile,
      settings,
      skills: settings.show_skills
        ? this.db.technologies
            .filter((row) => row.user_id === profile.user_id && row.is_public)
            .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
        : [],
      projects: projects.map((row) =>
        this.withCounts(row, {
          publicOnly: true,
          includeMilestones: settings.show_milestones,
          includeSkills: settings.show_skills,
        }),
      ),
      evidence: evidenceRows,
      milestones: settings.show_milestones
        ? this.db.milestones
            .filter((row) => row.user_id === profile.user_id && publicIds.has(row.project_id))
            .sort((a, b) => a.position - b.position)
        : [],
      education: settings.show_education
        ? this.db.education
            .filter((row) => row.user_id === profile.user_id && row.is_public)
            .sort((a, b) => a.position - b.position)
        : [],
      experience: settings.show_experience
        ? this.db.experience
            .filter((row) => row.user_id === profile.user_id && row.is_public)
            .sort((a, b) => b.start_date.localeCompare(a.start_date))
        : [],
      certifications: settings.show_certifications
        ? this.db.certifications.filter((row) => row.user_id === profile.user_id && row.is_public)
        : [],
      achievements: settings.show_achievements
        ? this.db.achievements.filter((row) => row.user_id === profile.user_id && row.is_public)
        : [],
    };
  }

  async searchPublicPortfolios(query: ExploreQuery = {}): Promise<PublicPortfolioCard[]> {
    const published = this.db.portfolio_settings.filter((row) => row.is_published);
    const cards: PublicPortfolioCard[] = [];

    for (const settings of published) {
      const profile = this.db.profiles.find((row) => row.user_id === settings.user_id);
      if (!profile) continue;

      const projects = this.db.projects.filter(
        (row) =>
          row.user_id === profile.user_id &&
          row.is_public &&
          row.archived_at === null &&
          PUBLIC_STATUSES.includes(row.status),
      );
      const techNames = settings.show_skills
        ? unique(
            projects.flatMap(
              (project) => this.technologyNamesFor(profile.user_id).get(project.id) ?? [],
            ),
          )
        : [];

      if (query.q) {
        const needle = query.q.toLowerCase();
        const haystack = [
          profile.username,
          profile.display_name,
          settings.headline ?? "",
          settings.about ?? "",
          ...projects.map((project) => project.name),
          ...techNames,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) continue;
      }

      if (query.technology) {
        const target = query.technology.toLowerCase();
        if (!techNames.some((name) => name.toLowerCase() === target)) continue;
      }

      if (query.category) {
        if (!projects.some((project) => project.category === query.category)) continue;
      }

      cards.push({
        profile,
        headline: settings.headline,
        technologies: techNames,
        project_count: projects.length,
        featured: projects
          .filter((project) => project.is_featured)
          .slice(0, 2)
          .map((project) => ({
            name: project.name,
            slug: project.slug,
            category: project.category,
            short_description: project.short_description,
          })),
        updated_at:
          projects.map((project) => project.updated_at).sort((a, b) => b.localeCompare(a))[0] ??
          settings.updated_at,
      });
    }

    return cards
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .slice(0, query.limit ?? 60);
  }

  async getPublicProject(username: string, slug: string) {
    const portfolio = await this.getPublicPortfolio(username);
    if (!portfolio) return null;
    const project = portfolio.projects.find((row) => row.slug === slug);
    if (!project) return null;
    return { portfolio, project };
  }

  // --- internals ---------------------------------------------------------
  private makeSettings(userId: string): PortfolioSettings {
    return {
      id: randomUUID(),
      user_id: userId,
      is_published: false,
      headline: null,
      about: null,
      show_about: true,
      show_email: false,
      contact_email: null,
      show_education: true,
      show_experience: true,
      show_certifications: true,
      show_achievements: true,
      show_skills: true,
      show_milestones: true,
      show_github: true,
      seo_title: null,
      seo_description: null,
      social_links: {},
      published_at: null,
      created_at: now(),
      updated_at: now(),
    };
  }

  private technologyNamesFor(userId: string): Map<string, string[]> {
    const map = new Map<string, string[]>();
    for (const link of this.db.project_technologies.filter((row) => row.user_id === userId)) {
      const technology = this.db.technologies.find((row) => row.id === link.technology_id);
      if (!technology) continue;
      map.set(link.project_id, [...(map.get(link.project_id) ?? []), technology.name]);
    }
    return map;
  }

  private withCounts(
    project: Project,
    options: { publicOnly?: boolean; includeMilestones?: boolean; includeSkills?: boolean } = {},
  ): ProjectWithCounts {
    const technologyNames =
      options.includeSkills === false
        ? []
        : (this.technologyNamesFor(project.user_id).get(project.id) ?? []);
    const evidence = this.db.evidence.filter(
      (row) =>
        row.project_id === project.id && (!options.publicOnly || row.visibility === "public"),
    );
    const milestones = this.db.milestones.filter((row) => row.project_id === project.id);
    const counted = options.includeMilestones === false ? [] : milestones;

    return {
      ...project,
      technology_names: technologyNames.sort((a, b) => a.localeCompare(b)),
      evidence_count: evidence.length,
      milestone_total: counted.length,
      milestone_completed: counted.filter((row) => row.status === "completed").length,
    };
  }

  private uniqueProjectSlug(userId: string, base: string, exceptId?: string): string {
    const existing = new Set(
      this.db.projects
        .filter((row) => row.user_id === userId && row.id !== exceptId)
        .map((row) => row.slug),
    );
    if (!existing.has(base)) return base;
    let suffix = 2;
    while (existing.has(`${base}-${suffix}`)) suffix += 1;
    return `${base}-${suffix}`;
  }

  private removeOwned<T extends { id: string; user_id: string }>(
    rows: T[],
    userId: string,
    id: string,
    label: string,
  ): T[] {
    const index = rows.findIndex((row) => row.id === id && row.user_id === userId);
    if (index === -1) throw new NotFoundError(`${label} not found.`);
    rows.splice(index, 1);
    return rows;
  }
}

function repoFullName(url: string): string | null {
  const match = url.match(/github\.com\/([\w.-]+)\/([\w.-]+)/i);
  if (!match) return null;
  return `${match[1]}/${match[2]!.replace(/\.git$/, "")}`;
}

export function createDemoStore(): DemoStore {
  return new DemoStore(getDemoDatabase());
}

export function demoStoreFor(db: DemoDB): DemoStore {
  return new DemoStore(db);
}
