import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AppError,
  ConflictError,
  ConfigurationError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import type {
  Achievement,
  ActivityEvent,
  AnalyticsEvent,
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
  ProjectWithCounts,
  PublicPortfolio,
  PublicPortfolioCard,
  Resume,
  ResumeContact,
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

const PUBLIC_STATUSES = new Set(["planning", "in_progress", "completed"]);

/** Map Postgres errors onto safe, typed application errors. */
function fail(error: { code?: string; message?: string } | null, fallback: string): never {
  const code = error?.code;
  if (code === "23505") throw new ConflictError("That value already exists.");
  if (code === "23503") throw new ValidationError("A related record does not exist.");
  if (code === "23514")
    throw new ValidationError("That value does not meet the database constraints.");
  if (code === "42501" || code === "42P01" || code === "PGRST301") {
    throw new ForbiddenError();
  }
  if (code === "PGRST116") throw new NotFoundError();
  throw new AppError(fallback, { status: 500 });
}

const toNull = <T>(value: T | undefined | null): T | null => (value === undefined ? null : value);

/**
 * Supabase adapter.
 *
 * Every query runs through the request-scoped client created by
 * `createSupabaseServerClient`, so Postgres Row Level Security — not this file
 * — is the authority on who can read or write a row. Each write additionally
 * filters on `user_id` so a policy mistake still cannot touch another account.
 */
export class SupabaseStore implements DataStore {
  readonly kind = "supabase" as const;

  constructor(private readonly client: SupabaseClient) {}

  // --- profiles -----------------------------------------------------------
  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await this.client
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) fail(error, "Could not load your profile.");
    return (data as Profile | null) ?? null;
  }

  async getProfileByUsername(username: string): Promise<Profile | null> {
    // Exact, normalised match: an `ilike` pattern would let `/u/%` scan every
    // profile and could return an unrelated owner.
    const { data, error } = await this.client
      .from("profiles")
      .select("*")
      .eq("username", username.trim().toLowerCase())
      .maybeSingle();
    if (error) fail(error, "Could not load that profile.");
    return (data as Profile | null) ?? null;
  }

  async createProfile(input: {
    user_id: string;
    username: string;
    display_name: string;
    avatar_url?: string | null;
  }): Promise<Profile> {
    const payload = {
      id: input.user_id,
      user_id: input.user_id,
      username: input.username.toLowerCase(),
      display_name: input.display_name,
      avatar_url: input.avatar_url ?? null,
    };
    const { data, error } = await this.client.from("profiles").insert(payload).select("*").single();
    if (error) fail(error, "Could not create your profile.");
    return data as Profile;
  }

  async updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile> {
    const payload: Record<string, unknown> = {};
    for (const key of [
      "username",
      "display_name",
      "headline",
      "bio",
      "location",
      "website_url",
      "avatar_url",
    ]) {
      if (patch[key as keyof Profile] !== undefined) payload[key] = patch[key as keyof Profile];
    }
    if (typeof payload.username === "string") payload.username = payload.username.toLowerCase();

    const { data, error } = await this.client
      .from("profiles")
      .update(payload)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update your profile.");
    return data as Profile;
  }

  async usernameTaken(username: string, exceptUserId?: string): Promise<boolean> {
    // Exact match on the normalised value: `ilike` would treat `%` in a probe as
    // a wildcard and scan every profile.
    const { data, error } = await this.client
      .from("profiles")
      .select("user_id")
      .eq("username", username.trim().toLowerCase())
      .limit(1);
    if (error) fail(error, "Could not check that username.");
    const rows = (data ?? []) as { user_id: string }[];
    return rows.some((row) => row.user_id !== exceptUserId);
  }

  // --- portfolio settings ------------------------------------------------
  async getPortfolioSettings(userId: string): Promise<PortfolioSettings> {
    const { data, error } = await this.client
      .from("portfolio_settings")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) fail(error, "Could not load your portfolio settings.");
    if (data) return data as PortfolioSettings;

    const { data: created, error: insertError } = await this.client
      .from("portfolio_settings")
      .insert({ user_id: userId })
      .select("*")
      .single();
    if (insertError) fail(insertError, "Could not create your portfolio settings.");
    return created as PortfolioSettings;
  }

  async updatePortfolioSettings(
    userId: string,
    patch: Partial<PortfolioSettings>,
  ): Promise<PortfolioSettings> {
    const payload: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(patch)) {
      if (key === "id" || key === "user_id" || key === "created_at" || key === "updated_at")
        continue;
      if (value !== undefined) payload[key] = value;
    }
    if (patch.is_published === true) payload.published_at = new Date().toISOString();

    const { data, error } = await this.client
      .from("portfolio_settings")
      .update(payload)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not save your portfolio settings.");
    return data as PortfolioSettings;
  }

  // --- projects ----------------------------------------------------------
  async listProjects(userId: string, filter: ProjectFilter = {}): Promise<ProjectWithCounts[]> {
    let query = this.client.from("projects").select("*").eq("user_id", userId);

    const status = filter.status ?? "all";
    if (status !== "all") {
      query = query.eq("status", status);
    } else if (!filter.includeArchived) {
      query = query.neq("status", "archived").is("archived_at", null);
    }

    if (filter.visibility === "public") query = query.eq("is_public", true);
    if (filter.visibility === "private") query = query.eq("is_public", false);
    if (filter.category) query = query.eq("category", filter.category);
    if (filter.search) {
      const needle = filter.search
        .trim()
        .replace(/[%,()]/g, " ")
        .slice(0, 80);
      query = query.or(
        `name.ilike.%${needle}%,short_description.ilike.%${needle}%,description.ilike.%${needle}%,category.ilike.%${needle}%`,
      );
    }

    switch (filter.sort ?? "updated") {
      case "name":
        query = query.order("name", { ascending: true });
        break;
      case "recent":
        query = query.order("created_at", { ascending: false });
        break;
      case "completion":
        query = query.order("completion_date", { ascending: false, nullsFirst: false });
        break;
      case "status":
        query = query
          .order("status", { ascending: true })
          .order("updated_at", { ascending: false });
        break;
      default:
        query = query.order("updated_at", { ascending: false });
    }

    if (filter.limit) query = query.limit(filter.limit);

    const { data, error } = await query;
    if (error) fail(error, "Could not load your projects.");
    let rows = (data ?? []) as unknown as Project[];

    if (filter.technology) {
      const names = await this.technologyMap(userId);
      const target = filter.technology.toLowerCase();
      rows = rows.filter((row) =>
        (names.get(row.id) ?? []).some((name) => name.toLowerCase() === target),
      );
    }

    return this.decorateProjects(userId, rows);
  }

  async getProject(userId: string, id: string): Promise<ProjectWithCounts | null> {
    const { data, error } = await this.client
      .from("projects")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) fail(error, "Could not load that project.");
    if (!data) return null;
    const [decorated] = await this.decorateProjects(userId, [data as unknown as Project]);
    return decorated ?? null;
  }

  async createProject(userId: string, input: ProjectInput): Promise<Project> {
    const slug = await this.uniqueSlug(userId, slugify(input.name) || "project");
    const payload = {
      user_id: userId,
      name: input.name,
      slug,
      short_description: input.short_description,
      description: input.description ?? "",
      category: input.category,
      status: input.status ?? "planning",
      repo_url: toNull(input.repo_url),
      repo_full_name: input.repo_url ? repoFullName(input.repo_url) : null,
      demo_url: toNull(input.demo_url),
      image_url: toNull(input.image_url),
      start_date: toNull(input.start_date),
      completion_date: toNull(input.completion_date),
      challenges: toNull(input.challenges),
      solutions: toNull(input.solutions),
      lessons: toNull(input.lessons),
      future_improvements: toNull(input.future_improvements),
      is_public: input.is_public ?? false,
      is_featured: input.is_featured ?? false,
      source: input.source ?? "manual",
      github_meta: input.github_meta ?? null,
      github_synced_at: input.github_meta ? new Date().toISOString() : null,
      archived_at: input.status === "archived" ? new Date().toISOString() : null,
    };

    const { data, error } = await this.client.from("projects").insert(payload).select("*").single();
    if (error) fail(error, "Could not create that project.");

    const project = data as unknown as Project;
    if (input.technologies?.length) {
      await this.setProjectTechnologies(userId, project.id, input.technologies);
    }
    return project;
  }

  async updateProject(userId: string, id: string, patch: ProjectPatch): Promise<Project> {
    const payload: Record<string, unknown> = {};

    if (patch.name !== undefined) {
      payload.name = patch.name;
      payload.slug = await this.uniqueSlug(userId, slugify(patch.name) || "project", id);
    }
    if (patch.repo_url !== undefined) {
      payload.repo_url = toNull(patch.repo_url);
      payload.repo_full_name = patch.repo_url ? repoFullName(patch.repo_url) : null;
    }
    if (patch.status !== undefined) {
      payload.status = patch.status;
      payload.archived_at = patch.status === "archived" ? new Date().toISOString() : null;
    }
    if (patch.archived_at !== undefined) payload.archived_at = patch.archived_at;
    if (patch.archived_from_status !== undefined) {
      payload.archived_from_status = patch.archived_from_status;
    }

    for (const key of [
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
    ] as const) {
      if (patch[key] !== undefined) payload[key] = patch[key];
    }
    if (patch.github_meta !== undefined) payload.github_synced_at = new Date().toISOString();

    const { data, error } = await this.client
      .from("projects")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that project.");

    if (patch.technologies) {
      await this.setProjectTechnologies(userId, id, patch.technologies);
    }
    return data as unknown as Project;
  }

  async deleteProject(userId: string, id: string): Promise<void> {
    const evidenceRows = await this.client
      .from("evidence")
      .select("file_path")
      .eq("project_id", id)
      .eq("user_id", userId);
    if (!evidenceRows.error) {
      for (const row of (evidenceRows.data ?? []) as { file_path: string | null }[]) {
        if (row.file_path) {
          await this.client.storage.from("evidence").remove([row.file_path]);
        }
      }
    }

    const { error } = await this.client
      .from("projects")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not delete that project.");
  }

  async countProjects(userId: string) {
    const [total, published, archived] = await Promise.all([
      this.client
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId),
      this.client
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_public", true)
        .neq("status", "archived"),
      this.client
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("status", "archived"),
    ]);

    if (total.error) fail(total.error, "Could not count your projects.");
    return {
      total: total.count ?? 0,
      published: published.count ?? 0,
      archived: archived.count ?? 0,
    };
  }

  // --- technologies ------------------------------------------------------
  async listTechnologies(userId: string): Promise<TechnologyWithUsage[]> {
    const [{ data: technologies, error }, names, projects] = await Promise.all([
      this.client.from("technologies").select("*").eq("user_id", userId),
      this.technologyUsage(userId),
      this.client.from("projects").select("id, name").eq("user_id", userId),
    ]);
    if (error) fail(error, "Could not load your skills.");

    const projectNames = new Map(
      ((projects.data ?? []) as { id: string; name: string }[]).map((row) => [row.id, row.name]),
    );

    return ((technologies ?? []) as Technology[])
      .map((row) => {
        const used = names.get(row.id);
        return {
          ...row,
          project_count: used?.size ?? 0,
          project_names: [...(used ?? [])]
            .map((projectId) => projectNames.get(projectId) ?? "")
            .filter(Boolean),
        };
      })
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  }

  async createTechnology(userId: string, input: TechnologyInput): Promise<Technology> {
    const { data, error } = await this.client
      .from("technologies")
      .insert({
        user_id: userId,
        name: input.name.trim(),
        category: input.category ?? "Other",
        last_used_on: toNull(input.last_used_on),
        is_public: input.is_public ?? true,
      })
      .select("*")
      .single();
    if (error) fail(error, `Could not add “${input.name}”.`);
    return data as Technology;
  }

  async updateTechnology(
    userId: string,
    id: string,
    patch: Partial<TechnologyInput>,
  ): Promise<Technology> {
    const payload: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(patch)) {
      if (value !== undefined) payload[key] = value;
    }
    const { data, error } = await this.client
      .from("technologies")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that skill.");
    return data as Technology;
  }

  async deleteTechnology(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from("technologies")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not remove that skill.");
  }

  async setProjectTechnologies(userId: string, projectId: string, names: string[]): Promise<void> {
    const { error: deleteError } = await this.client
      .from("project_technologies")
      .delete()
      .eq("project_id", projectId)
      .eq("user_id", userId);
    if (deleteError) fail(deleteError, "Could not update the project technologies.");

    for (const raw of unique(names.map((name) => name.trim()).filter(Boolean))) {
      const { data: existing } = await this.client
        .from("technologies")
        .select("id")
        .eq("user_id", userId)
        .ilike("name", raw.replace(/[%_]/g, ""))
        .maybeSingle();

      let technologyId = (existing as { id: string } | null)?.id;
      if (!technologyId) {
        const { data: created, error } = await this.client
          .from("technologies")
          .insert({ user_id: userId, name: raw })
          .select("id")
          .single();
        if (error) fail(error, `Could not add “${raw}”.`);
        technologyId = (created as { id: string }).id;
      }

      const { error: linkError } = await this.client
        .from("project_technologies")
        .upsert(
          { user_id: userId, project_id: projectId, technology_id: technologyId },
          { onConflict: "project_id,technology_id", ignoreDuplicates: true },
        );
      if (linkError) fail(linkError, "Could not link that technology.");
    }
  }

  async getProjectTechnologies(userId: string, projectId: string): Promise<Technology[]> {
    const { data, error } = await this.client
      .from("project_technologies")
      .select("technology_id, technologies(*)")
      .eq("project_id", projectId)
      .eq("user_id", userId);
    if (error) fail(error, "Could not load project technologies.");
    return ((data ?? []) as unknown as { technologies: Technology | null }[])
      .map((row) => row.technologies)
      .filter((row): row is Technology => Boolean(row));
  }

  // --- evidence ----------------------------------------------------------
  async listEvidence(userId: string, filter: EvidenceFilter = {}): Promise<Evidence[]> {
    let query = this.client.from("evidence").select("*").eq("user_id", userId);
    if (filter.projectId) query = query.eq("project_id", filter.projectId);
    if (filter.type) query = query.eq("evidence_type", filter.type);
    if (filter.visibility) query = query.eq("visibility", filter.visibility);
    if (filter.search) {
      const needle = filter.search
        .trim()
        .replace(/[%,()]/g, " ")
        .slice(0, 80);
      query = query.or(`title.ilike.%${needle}%,description.ilike.%${needle}%`);
    }
    query = query
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false });
    if (filter.limit) query = query.limit(filter.limit);

    const { data, error } = await query;
    if (error) fail(error, "Could not load your evidence.");
    return (data ?? []) as Evidence[];
  }

  async getEvidence(userId: string, id: string): Promise<Evidence | null> {
    const { data, error } = await this.client
      .from("evidence")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) fail(error, "Could not load that evidence.");
    return (data as Evidence | null) ?? null;
  }

  async getEvidenceForAccess(
    evidenceId: string,
    viewerId: string | null,
  ): Promise<Evidence | null> {
    const { data, error } = await this.client
      .from("evidence")
      .select("*")
      .eq("id", evidenceId)
      .maybeSingle();
    if (error) fail(error, "Could not load that evidence.");
    const row = data as Evidence | null;
    if (!row) return null;
    if (viewerId && row.user_id === viewerId) return row;
    if (row.visibility !== "public") return null;

    const [{ data: project }, { data: settings }] = await Promise.all([
      this.client
        .from("projects")
        .select("id, is_public, archived_at, status")
        .eq("id", row.project_id)
        .maybeSingle(),
      this.client
        .from("public_portfolio_settings")
        .select("is_published")
        .eq("user_id", row.user_id)
        .maybeSingle(),
    ]);

    const projectRow = project as {
      is_public: boolean;
      archived_at: string | null;
      status: string;
    } | null;
    const settingsRow = settings as { is_published: boolean } | null;

    if (
      !projectRow?.is_public ||
      projectRow.archived_at ||
      !PUBLIC_STATUSES.has(projectRow.status)
    ) {
      return null;
    }
    if (!settingsRow?.is_published) return null;
    return row;
  }

  async createEvidence(userId: string, input: EvidenceInput): Promise<Evidence> {
    const { data, error } = await this.client
      .from("evidence")
      .insert({
        user_id: userId,
        project_id: input.project_id,
        title: input.title,
        description: toNull(input.description),
        evidence_type: input.evidence_type,
        url: toNull(input.url),
        file_path: toNull(input.file_path),
        file_name: toNull(input.file_name),
        file_size: toNull(input.file_size),
        mime_type: toNull(input.mime_type),
        occurred_on: input.occurred_on ?? new Date().toISOString().slice(0, 10),
        visibility: input.visibility ?? "private",
        origin: input.origin ?? "user",
      })
      .select("*")
      .single();
    if (error) fail(error, "Could not save that evidence.");
    return data as Evidence;
  }

  async updateEvidence(
    userId: string,
    id: string,
    patch: Partial<EvidenceInput>,
  ): Promise<Evidence> {
    const payload: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(patch)) {
      if (value !== undefined) payload[key] = value;
    }
    const { data, error } = await this.client
      .from("evidence")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that evidence.");
    return data as Evidence;
  }

  async deleteEvidence(userId: string, id: string): Promise<void> {
    const { data: row } = await this.client
      .from("evidence")
      .select("file_path")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    if (row && (row as { file_path: string | null }).file_path) {
      await this.client.storage.from("evidence").remove([(row as { file_path: string }).file_path]);
    }

    const { error } = await this.client
      .from("evidence")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not delete that evidence.");
  }

  async countEvidence(userId: string): Promise<number> {
    const { count, error } = await this.client
      .from("evidence")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) fail(error, "Could not count evidence.");
    return count ?? 0;
  }

  async saveFile(
    userId: string,
    file: { name: string; mimeType: string; bytes: Uint8Array },
  ): Promise<string> {
    if (file.bytes.byteLength > 10 * 1024 * 1024) {
      throw new ValidationError("Files must be 10 MB or smaller.");
    }
    const extension = file.name.includes(".") ? file.name.split(".").pop() : "bin";
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await this.client.storage.from("evidence").upload(path, file.bytes, {
      contentType: file.mimeType,
      upsert: false,
    });
    if (error) fail(null, "Could not upload that file.");
    return path;
  }

  async readFile(userId: string, path: string): Promise<StoredFile | null> {
    if (!path.startsWith(`${userId}/`)) return null;
    const { data, error } = await this.client.storage.from("evidence").download(path);
    if (error || !data) return null;
    const bytes = new Uint8Array(await data.arrayBuffer());
    return {
      name: path.split("/").pop() ?? "file",
      mimeType: data.type || "application/octet-stream",
      size: bytes.byteLength,
      bytes,
      ownerId: userId,
    };
  }

  async deleteFile(userId: string, path: string): Promise<void> {
    if (!path.startsWith(`${userId}/`)) return;
    await this.client.storage.from("evidence").remove([path]);
  }

  // --- milestones --------------------------------------------------------
  async listMilestones(userId: string, projectId?: string): Promise<Milestone[]> {
    let query = this.client.from("milestones").select("*").eq("user_id", userId);
    if (projectId) query = query.eq("project_id", projectId);
    const { data, error } = await query.order("position", { ascending: true });
    if (error) fail(error, "Could not load your milestones.");
    return (data ?? []) as Milestone[];
  }

  async createMilestone(userId: string, input: MilestoneInput): Promise<Milestone> {
    const { count } = await this.client
      .from("milestones")
      .select("id", { count: "exact", head: true })
      .eq("project_id", input.project_id)
      .eq("user_id", userId);

    const status = input.status ?? "pending";
    const { data, error } = await this.client
      .from("milestones")
      .insert({
        user_id: userId,
        project_id: input.project_id,
        title: input.title,
        description: toNull(input.description),
        status,
        completed_at: status === "completed" ? new Date().toISOString() : null,
        due_on: toNull(input.due_on),
        evidence_id: toNull(input.evidence_id),
        position: (count ?? 0) + 1,
      })
      .select("*")
      .single();
    if (error) fail(error, "Could not create that milestone.");
    return data as Milestone;
  }

  async updateMilestone(
    userId: string,
    id: string,
    patch: Partial<MilestoneInput>,
  ): Promise<Milestone> {
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.description !== undefined) payload.description = patch.description;
    if (patch.due_on !== undefined) payload.due_on = patch.due_on;
    if (patch.evidence_id !== undefined) payload.evidence_id = patch.evidence_id;
    if (patch.status !== undefined) {
      payload.status = patch.status;
      payload.completed_at = patch.status === "completed" ? new Date().toISOString() : null;
    }

    const { data, error } = await this.client
      .from("milestones")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that milestone.");
    return data as Milestone;
  }

  async deleteMilestone(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from("milestones")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not delete that milestone.");
  }

  // --- resume ------------------------------------------------------------
  async getResume(userId: string): Promise<Resume> {
    const { data, error } = await this.client
      .from("resumes")
      .select("*")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) fail(error, "Could not load your resume.");
    if (data) return data as Resume;

    const profile = await this.getProfile(userId);
    const { data: created, error: insertError } = await this.client
      .from("resumes")
      .insert({
        user_id: userId,
        title: "My Resume",
        is_default: true,
        contact: {
          full_name: profile?.display_name ?? "",
          email: "",
          phone: "",
          location: profile?.location ?? "",
          website: profile?.website_url ?? "",
          github: "",
          linkedin: "",
        },
      })
      .select("*")
      .single();
    if (insertError) fail(insertError, "Could not create your resume.");
    return created as Resume;
  }

  async updateResume(userId: string, patch: ResumePatch): Promise<Resume> {
    const current = await this.getResume(userId);
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.template !== undefined) payload.template = patch.template;
    if (patch.summary !== undefined) payload.summary = patch.summary;
    if (patch.section_order !== undefined) payload.section_order = patch.section_order;
    if (patch.included_project_ids !== undefined)
      payload.included_project_ids = patch.included_project_ids;
    if (patch.contact !== undefined) {
      payload.contact = { ...(current.contact as ResumeContact), ...patch.contact };
    }

    const { data, error } = await this.client
      .from("resumes")
      .update(payload)
      .eq("id", current.id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not save your resume.");
    return data as Resume;
  }

  async listEducation(userId: string): Promise<Education[]> {
    const { data, error } = await this.client
      .from("education")
      .select("*")
      .eq("user_id", userId)
      .order("position", { ascending: true });
    if (error) fail(error, "Could not load education.");
    return (data ?? []) as Education[];
  }

  async createEducation(
    userId: string,
    input: Omit<Education, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Education> {
    const { count } = await this.client
      .from("education")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    const { data, error } = await this.client
      .from("education")
      .insert({ ...input, user_id: userId, position: (count ?? 0) + 1 })
      .select("*")
      .single();
    if (error) fail(error, "Could not save that education entry.");
    return data as Education;
  }

  async updateEducation(userId: string, id: string, patch: Partial<Education>): Promise<Education> {
    const { data, error } = await this.client
      .from("education")
      .update(patch)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that education entry.");
    return data as Education;
  }

  async deleteEducation(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from("education")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not delete that education entry.");
  }

  async listExperience(userId: string): Promise<Experience[]> {
    const { data, error } = await this.client
      .from("experience")
      .select("*")
      .eq("user_id", userId)
      .order("position", { ascending: true });
    if (error) fail(error, "Could not load experience.");
    return (data ?? []) as Experience[];
  }

  async createExperience(
    userId: string,
    input: Omit<Experience, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Experience> {
    const { count } = await this.client
      .from("experience")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    const { data, error } = await this.client
      .from("experience")
      .insert({ ...input, user_id: userId, position: (count ?? 0) + 1 })
      .select("*")
      .single();
    if (error) fail(error, "Could not save that experience entry.");
    return data as Experience;
  }

  async updateExperience(
    userId: string,
    id: string,
    patch: Partial<Experience>,
  ): Promise<Experience> {
    const { data, error } = await this.client
      .from("experience")
      .update(patch)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that experience entry.");
    return data as Experience;
  }

  async deleteExperience(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from("experience")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not delete that experience entry.");
  }

  async listCertifications(userId: string): Promise<Certification[]> {
    const { data, error } = await this.client
      .from("certifications")
      .select("*")
      .eq("user_id", userId)
      .order("position", { ascending: true });
    if (error) fail(error, "Could not load certifications.");
    return (data ?? []) as Certification[];
  }

  async createCertification(
    userId: string,
    input: Omit<Certification, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Certification> {
    const { count } = await this.client
      .from("certifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    const { data, error } = await this.client
      .from("certifications")
      .insert({ ...input, user_id: userId, position: (count ?? 0) + 1 })
      .select("*")
      .single();
    if (error) fail(error, "Could not save that certification.");
    return data as Certification;
  }

  async updateCertification(
    userId: string,
    id: string,
    patch: Partial<Certification>,
  ): Promise<Certification> {
    const { data, error } = await this.client
      .from("certifications")
      .update(patch)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that certification.");
    return data as Certification;
  }

  async deleteCertification(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from("certifications")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not delete that certification.");
  }

  async listAchievements(userId: string): Promise<Achievement[]> {
    const { data, error } = await this.client
      .from("achievements")
      .select("*")
      .eq("user_id", userId)
      .order("position", { ascending: true });
    if (error) fail(error, "Could not load achievements.");
    return (data ?? []) as Achievement[];
  }

  async createAchievement(
    userId: string,
    input: Omit<Achievement, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Achievement> {
    const { count } = await this.client
      .from("achievements")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    const { data, error } = await this.client
      .from("achievements")
      .insert({ ...input, user_id: userId, position: (count ?? 0) + 1 })
      .select("*")
      .single();
    if (error) fail(error, "Could not save that achievement.");
    return data as Achievement;
  }

  async updateAchievement(
    userId: string,
    id: string,
    patch: Partial<Achievement>,
  ): Promise<Achievement> {
    const { data, error } = await this.client
      .from("achievements")
      .update(patch)
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) fail(error, "Could not update that achievement.");
    return data as Achievement;
  }

  async deleteAchievement(userId: string, id: string): Promise<void> {
    const { error } = await this.client
      .from("achievements")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) fail(error, "Could not delete that achievement.");
  }

  // --- github ------------------------------------------------------------
  async getGithubConnection(userId: string): Promise<GithubConnection | null> {
    const { data, error } = await this.client
      .from("github_connections")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) fail(error, "Could not load your GitHub connection.");
    return (data as GithubConnection | null) ?? null;
  }

  async saveGithubConnection(
    userId: string,
    input: Omit<
      GithubConnection,
      "id" | "user_id" | "connected_at" | "last_synced_at" | "revoked_at"
    >,
  ): Promise<GithubConnection> {
    const { data, error } = await this.client
      .from("github_connections")
      .upsert(
        { ...input, user_id: userId, last_synced_at: new Date().toISOString(), revoked_at: null },
        { onConflict: "user_id" },
      )
      .select("*")
      .single();
    if (error) fail(error, "Could not save your GitHub connection.");
    return data as GithubConnection;
  }

  async touchGithubConnection(
    userId: string,
    patch: { last_synced_at?: string; scopes?: string },
  ): Promise<void> {
    const { error } = await this.client
      .from("github_connections")
      .update(patch)
      .eq("user_id", userId);
    if (error) fail(error, "Could not update your GitHub connection.");
  }

  async deleteGithubConnection(userId: string): Promise<void> {
    const { error } = await this.client.from("github_connections").delete().eq("user_id", userId);
    if (error) fail(error, "Could not disconnect GitHub.");
  }

  // --- activity ----------------------------------------------------------
  async listActivity(userId: string, filter: ActivityFilter = {}): Promise<ActivityEvent[]> {
    let query = this.client.from("activity_events").select("*").eq("user_id", userId);
    if (filter.projectId) query = query.eq("project_id", filter.projectId);
    if (filter.type) query = query.eq("type", filter.type);
    if (filter.since) query = query.gte("created_at", filter.since);
    query = query.order("created_at", { ascending: false });
    if (filter.limit) query = query.limit(filter.limit);

    const { data, error } = await query;
    if (error) fail(error, "Could not load your activity.");
    return (data ?? []) as ActivityEvent[];
  }

  async recordActivity(
    userId: string,
    input: {
      type: ActivityEvent["type"];
      message: string;
      projectId?: string | null;
      metadata?: Record<string, unknown>;
    },
  ): Promise<ActivityEvent> {
    const { data, error } = await this.client
      .from("activity_events")
      .insert({
        user_id: userId,
        type: input.type,
        message: input.message,
        project_id: input.projectId ?? null,
        metadata: input.metadata ?? {},
      })
      .select("*")
      .single();
    if (error) fail(error, "Could not record activity.");
    return data as ActivityEvent;
  }

  // --- analytics ---------------------------------------------------------
  async recordAnalyticsEvent(input: {
    ownerId: string;
    projectId?: string | null;
    type: "portfolio_view" | "project_view";
    path: string;
    referrerHost?: string | null;
    visitorHash?: string | null;
  }): Promise<void> {
    const { createSupabaseAdminClient } = await import("@/lib/supabase/admin");
    const admin = createSupabaseAdminClient();
    if (!admin) {
      throw new ConfigurationError(
        "Analytics needs SUPABASE_SERVICE_ROLE_KEY to write events past Row Level Security.",
      );
    }
    const { error } = await admin.from("portfolio_analytics").insert({
      owner_id: input.ownerId,
      project_id: input.projectId ?? null,
      event_type: input.type,
      path: input.path.slice(0, 300),
      referrer_host: input.referrerHost ?? null,
      visitor_hash: input.visitorHash ?? null,
    });
    if (error) fail(error, "Could not record that view.");
  }

  async getAnalytics(userId: string, rangeDays: number): Promise<AnalyticsSummary> {
    const cutoff = new Date(Date.now() - rangeDays * 86_400_000).toISOString();
    const { data, error } = await this.client
      .from("portfolio_analytics")
      .select("*")
      .eq("owner_id", userId)
      .gte("created_at", cutoff)
      .order("created_at", { ascending: true });
    if (error) fail(error, "Could not load analytics.");

    const events = (data ?? []) as AnalyticsEvent[];
    const projectIds = unique(events.map((row) => row.project_id).filter(Boolean) as string[]);
    const projectNames = new Map<string, string>();
    if (projectIds.length > 0) {
      const { data: projects } = await this.client
        .from("projects")
        .select("id, name")
        .in("id", projectIds);
      for (const row of (projects ?? []) as { id: string; name: string }[]) {
        projectNames.set(row.id, row.name);
      }
    }

    const daily: AnalyticsSummary["daily"] = [];
    for (let index = rangeDays - 1; index >= 0; index -= 1) {
      const day = new Date(Date.now() - index * 86_400_000).toISOString().slice(0, 10);
      daily.push({
        date: day,
        portfolio: events.filter(
          (row) => row.event_type === "portfolio_view" && row.created_at.slice(0, 10) === day,
        ).length,
        project: events.filter(
          (row) => row.event_type === "project_view" && row.created_at.slice(0, 10) === day,
        ).length,
      });
    }

    const projectCounts = new Map<string, number>();
    for (const row of events) {
      if (row.event_type === "project_view" && row.project_id) {
        projectCounts.set(row.project_id, (projectCounts.get(row.project_id) ?? 0) + 1);
      }
    }
    const referrers = new Map<string, number>();
    for (const row of events) {
      const host = row.referrer_host ?? "Direct";
      referrers.set(host, (referrers.get(host) ?? 0) + 1);
    }

    const { data: firstEvent } = await this.client
      .from("portfolio_analytics")
      .select("created_at")
      .eq("owner_id", userId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    return {
      rangeDays,
      portfolioViews: events.filter((row) => row.event_type === "portfolio_view").length,
      projectViews: events.filter((row) => row.event_type === "project_view").length,
      uniqueVisitors: unique(events.map((row) => row.visitor_hash).filter(Boolean) as string[])
        .length,
      daily,
      topProjects: [...projectCounts.entries()]
        .map(([project_id, views]) => ({
          project_id,
          name: projectNames.get(project_id) ?? "Deleted project",
          views,
        }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 5),
      referrers: [...referrers.entries()]
        .map(([host, views]) => ({ host, views }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 6),
      firstRecordedAt: (firstEvent as { created_at: string } | null)?.created_at ?? null,
      retentionDays: analyticsRetentionDays,
    };
  }

  // --- aggregations ------------------------------------------------------
  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const [projects, technologies, milestones, completed, evidence, resumes, views, projectViews] =
      await Promise.all([
        this.client.from("projects").select("id, is_public, status").eq("user_id", userId),
        this.client
          .from("technologies")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        this.client
          .from("milestones")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        this.client
          .from("milestones")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("status", "completed"),
        this.client
          .from("evidence")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        this.client
          .from("resumes")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        this.client
          .from("portfolio_analytics")
          .select("id", { count: "exact", head: true })
          .eq("owner_id", userId)
          .eq("event_type", "portfolio_view"),
        this.client
          .from("portfolio_analytics")
          .select("id", { count: "exact", head: true })
          .eq("owner_id", userId)
          .eq("event_type", "project_view"),
      ]);

    const projectRows = (projects.data ?? []) as { is_public: boolean; status: string }[];
    return {
      projectTotal: projectRows.length,
      projectPublished: projectRows.filter((row) => row.is_public && row.status !== "archived")
        .length,
      projectArchived: projectRows.filter((row) => row.status === "archived").length,
      technologiesUsed: technologies.count ?? 0,
      milestonesCompleted: completed.count ?? 0,
      milestonesTotal: milestones.count ?? 0,
      evidenceTotal: evidence.count ?? 0,
      portfolioViews: views.count ?? 0,
      projectViews: projectViews.count ?? 0,
      resumeCount: resumes.count ?? 0,
    };
  }

  // --- public reads ------------------------------------------------------
  async getPublicPortfolio(username: string): Promise<PublicPortfolio | null> {
    const profile = await this.getProfileByUsername(username);
    if (!profile) return null;

    // The settings table is owner-only; public reads use a view that hides the
    // contact email unless the owner enabled `show_email`.
    const { data: settingsRow, error: settingsError } = await this.client
      .from("public_portfolio_settings")
      .select("*")
      .eq("user_id", profile.user_id)
      .eq("is_published", true)
      .maybeSingle();
    if (settingsError) fail(settingsError, "Could not load that portfolio.");
    const settings = settingsRow as PortfolioSettings | null;
    if (!settings) return null;

    const { data: projectRows, error: projectError } = await this.client
      .from("projects")
      .select("*")
      .eq("user_id", profile.user_id)
      .eq("is_public", true)
      .is("archived_at", null)
      .order("is_featured", { ascending: false })
      .order("updated_at", { ascending: false });
    if (projectError) fail(projectError, "Could not load that portfolio.");

    const projects = ((projectRows ?? []) as unknown as Project[]).filter((row) =>
      PUBLIC_STATUSES.has(row.status),
    );
    const projectIds = projects.map((row) => row.id);

    const [
      skillsResult,
      evidenceResult,
      milestoneResult,
      educationResult,
      experienceResult,
      certificationResult,
      achievementResult,
    ] = await Promise.all([
      this.client
        .from("technologies")
        .select("*")
        .eq("user_id", profile.user_id)
        .eq("is_public", true)
        .order("category", { ascending: true }),
      projectIds.length
        ? this.client
            .from("evidence")
            .select("*")
            .eq("user_id", profile.user_id)
            .eq("visibility", "public")
            .in("project_id", projectIds)
            .order("occurred_on", { ascending: false })
        : Promise.resolve({ data: [] as Evidence[], error: null }),
      settings.show_milestones && projectIds.length
        ? this.client
            .from("milestones")
            .select("*")
            .eq("user_id", profile.user_id)
            .in("project_id", projectIds)
            .order("position", { ascending: true })
        : Promise.resolve({ data: [] as Milestone[], error: null }),
      settings.show_education
        ? this.client
            .from("education")
            .select("*")
            .eq("user_id", profile.user_id)
            .eq("is_public", true)
            .order("position", { ascending: true })
        : Promise.resolve({ data: [] as Education[], error: null }),
      settings.show_experience
        ? this.client
            .from("experience")
            .select("*")
            .eq("user_id", profile.user_id)
            .eq("is_public", true)
            .order("start_date", { ascending: false })
        : Promise.resolve({ data: [] as Experience[], error: null }),
      settings.show_certifications
        ? this.client
            .from("certifications")
            .select("*")
            .eq("user_id", profile.user_id)
            .eq("is_public", true)
        : Promise.resolve({ data: [] as Certification[], error: null }),
      settings.show_achievements
        ? this.client
            .from("achievements")
            .select("*")
            .eq("user_id", profile.user_id)
            .eq("is_public", true)
        : Promise.resolve({ data: [] as Achievement[], error: null }),
    ]);

    const decorated = await this.decorateProjects(profile.user_id, projects, {
      publicOnly: true,
      includeMilestones: settings.show_milestones,
      includeSkills: settings.show_skills,
    });

    return {
      profile,
      settings,
      skills: settings.show_skills ? ((skillsResult.data ?? []) as Technology[]) : [],
      projects: decorated,
      evidence: (evidenceResult.data ?? []) as Evidence[],
      milestones: (milestoneResult.data ?? []) as Milestone[],
      education: (educationResult.data ?? []) as Education[],
      experience: (experienceResult.data ?? []) as Experience[],
      certifications: (certificationResult.data ?? []) as Certification[],
      achievements: (achievementResult.data ?? []) as Achievement[],
    };
  }

  async searchPublicPortfolios(query: ExploreQuery = {}): Promise<PublicPortfolioCard[]> {
    const { data: settingsRows, error } = await this.client
      .from("public_portfolio_settings")
      .select("*")
      .eq("is_published", true);
    if (error) fail(error, "Could not load the directory.");
    const published = (settingsRows ?? []) as PortfolioSettings[];
    if (published.length === 0) return [];

    const ownerIds = published.map((row) => row.user_id);
    const [{ data: profileRows }, { data: projectRows }] = await Promise.all([
      this.client.from("profiles").select("*").in("user_id", ownerIds),
      this.client
        .from("projects")
        .select("*")
        .in("user_id", ownerIds)
        .eq("is_public", true)
        .is("archived_at", null),
    ]);

    const profiles = new Map(((profileRows ?? []) as Profile[]).map((row) => [row.user_id, row]));
    const projects = ((projectRows ?? []) as unknown as Project[]).filter((row) =>
      PUBLIC_STATUSES.has(row.status),
    );

    const techByProject = new Map<string, string[]>();
    if (projects.length > 0) {
      const { data: links } = await this.client
        .from("project_technologies")
        .select("project_id, technologies(name)")
        .in(
          "project_id",
          projects.map((row) => row.id),
        );
      for (const row of (links ?? []) as unknown as {
        project_id: string;
        technologies: { name: string } | null;
      }[]) {
        if (!row.technologies) continue;
        techByProject.set(row.project_id, [
          ...(techByProject.get(row.project_id) ?? []),
          row.technologies.name,
        ]);
      }
    }

    const cards: PublicPortfolioCard[] = [];
    for (const settings of published) {
      const profile = profiles.get(settings.user_id);
      if (!profile) continue;
      const owned = projects.filter((row) => row.user_id === settings.user_id);
      const technologies = settings.show_skills
        ? unique(owned.flatMap((row) => techByProject.get(row.id) ?? []))
        : [];

      if (query.q) {
        const needle = query.q.toLowerCase();
        const haystack = [
          profile.username,
          profile.display_name,
          settings.headline ?? "",
          settings.about ?? "",
          ...owned.map((row) => row.name),
          ...technologies,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) continue;
      }
      if (query.technology) {
        const target = query.technology.toLowerCase();
        if (!technologies.some((name) => name.toLowerCase() === target)) continue;
      }
      if (query.category && !owned.some((row) => row.category === query.category)) continue;

      cards.push({
        profile,
        headline: settings.headline,
        technologies,
        project_count: owned.length,
        featured: owned
          .filter((row) => row.is_featured)
          .slice(0, 2)
          .map((row) => ({
            name: row.name,
            slug: row.slug,
            category: row.category,
            short_description: row.short_description,
          })),
        updated_at:
          owned.map((row) => row.updated_at).sort((a, b) => b.localeCompare(a))[0] ??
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
  private async decorateProjects(
    userId: string,
    rows: Project[],
    options: { publicOnly?: boolean; includeMilestones?: boolean; includeSkills?: boolean } = {},
  ): Promise<ProjectWithCounts[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);

    const [techMap, evidenceResult, milestoneResult] = await Promise.all([
      this.technologyMap(userId),
      this.client
        .from("evidence")
        .select("project_id, visibility")
        .eq("user_id", userId)
        .in("project_id", ids),
      this.client
        .from("milestones")
        .select("project_id, status")
        .eq("user_id", userId)
        .in("project_id", ids),
    ]);

    const evidenceCounts = new Map<string, number>();
    for (const row of (evidenceResult.data ?? []) as { project_id: string; visibility: string }[]) {
      if (options.publicOnly && row.visibility !== "public") continue;
      evidenceCounts.set(row.project_id, (evidenceCounts.get(row.project_id) ?? 0) + 1);
    }

    const milestoneCounts = new Map<string, { total: number; completed: number }>();
    if (options.includeMilestones !== false) {
      for (const row of (milestoneResult.data ?? []) as { project_id: string; status: string }[]) {
        const current = milestoneCounts.get(row.project_id) ?? { total: 0, completed: 0 };
        current.total += 1;
        if (row.status === "completed") current.completed += 1;
        milestoneCounts.set(row.project_id, current);
      }
    }

    return rows.map((row) => ({
      ...row,
      technology_names:
        options.includeSkills === false
          ? []
          : (techMap.get(row.id) ?? []).sort((a, b) => a.localeCompare(b)),
      evidence_count: evidenceCounts.get(row.id) ?? 0,
      milestone_total: milestoneCounts.get(row.id)?.total ?? 0,
      milestone_completed: milestoneCounts.get(row.id)?.completed ?? 0,
    }));
  }

  private async technologyMap(userId: string): Promise<Map<string, string[]>> {
    const { data, error } = await this.client
      .from("project_technologies")
      .select("project_id, technologies(name)")
      .eq("user_id", userId);
    if (error) fail(error, "Could not load project technologies.");

    const map = new Map<string, string[]>();
    for (const row of (data ?? []) as unknown as {
      project_id: string;
      technologies: { name: string } | null;
    }[]) {
      if (!row.technologies) continue;
      map.set(row.project_id, [...(map.get(row.project_id) ?? []), row.technologies.name]);
    }
    return map;
  }

  private async technologyUsage(userId: string): Promise<Map<string, Set<string>>> {
    const { data, error } = await this.client
      .from("project_technologies")
      .select("project_id, technology_id")
      .eq("user_id", userId);
    if (error) fail(error, "Could not load skill usage.");

    const map = new Map<string, Set<string>>();
    for (const row of (data ?? []) as { project_id: string; technology_id: string }[]) {
      const set = map.get(row.technology_id) ?? new Set<string>();
      set.add(row.project_id);
      map.set(row.technology_id, set);
    }
    return map;
  }

  private async uniqueSlug(userId: string, base: string, exceptId?: string): Promise<string> {
    const { data, error } = await this.client
      .from("projects")
      .select("id, slug")
      .eq("user_id", userId)
      .like("slug", `${base}%`);
    if (error) fail(error, "Could not check the project URL.");

    const taken = new Set(
      ((data ?? []) as { id: string; slug: string }[])
        .filter((row) => row.id !== exceptId)
        .map((row) => row.slug),
    );
    if (!taken.has(base)) return base;
    let suffix = 2;
    while (taken.has(`${base}-${suffix}`)) suffix += 1;
    return `${base}-${suffix}`;
  }
}

function repoFullName(url: string): string | null {
  const match = url.match(/github\.com\/([\w.-]+)\/([\w.-]+)/i);
  if (!match) return null;
  return `${match[1]}/${match[2]!.replace(/\.git$/, "")}`;
}

export function createSupabaseStore(client: SupabaseClient): SupabaseStore {
  return new SupabaseStore(client);
}
