import type {
  Achievement,
  ActivityEvent,
  AnalyticsEventType,
  AnalyticsSummary,
  Certification,
  DashboardStats,
  Education,
  Evidence,
  EvidenceInput,
  EvidenceType,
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
  ResumePatch,
  Technology,
  TechnologyInput,
  Visibility,
} from "@/lib/types";

export interface ProjectFilter {
  status?: import("@/lib/types").ProjectStatus | "all";
  search?: string;
  category?: string;
  technology?: string;
  visibility?: "all" | "public" | "private";
  includeArchived?: boolean;
  sort?: "recent" | "updated" | "name" | "status" | "completion";
  limit?: number;
}

export interface EvidenceFilter {
  projectId?: string;
  type?: EvidenceType;
  visibility?: Visibility;
  search?: string;
  limit?: number;
}

export interface ActivityFilter {
  projectId?: string;
  type?: import("@/lib/types").ActivityType;
  since?: string;
  limit?: number;
}

export interface ExploreQuery {
  q?: string;
  technology?: string;
  category?: string;
  limit?: number;
}

export interface TechnologyWithUsage extends Technology {
  project_count: number;
  project_names: string[];
}

export interface StoredFile {
  name: string;
  mimeType: string;
  size: number;
  bytes: Uint8Array;
  ownerId: string;
}

/**
 * The single storage contract used by the application.
 *
 * Every method that touches private data takes a `userId` and every
 * implementation scopes its query to that id. In Supabase mode Row Level
 * Security is the second line of defence: even a bug in the adapter cannot
 * return another user's rows.
 */
export interface DataStore {
  readonly kind: "supabase" | "demo";

  // --- profiles -----------------------------------------------------------
  getProfile(userId: string): Promise<Profile | null>;
  getProfileByUsername(username: string): Promise<Profile | null>;
  createProfile(input: {
    user_id: string;
    username: string;
    display_name: string;
    avatar_url?: string | null;
  }): Promise<Profile>;
  updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile>;
  usernameTaken(username: string, exceptUserId?: string): Promise<boolean>;

  // --- portfolio settings ------------------------------------------------
  getPortfolioSettings(userId: string): Promise<PortfolioSettings>;
  updatePortfolioSettings(
    userId: string,
    patch: Partial<PortfolioSettings>,
  ): Promise<PortfolioSettings>;

  // --- projects ----------------------------------------------------------
  listProjects(userId: string, filter?: ProjectFilter): Promise<ProjectWithCounts[]>;
  getProject(userId: string, id: string): Promise<ProjectWithCounts | null>;
  createProject(userId: string, input: ProjectInput): Promise<Project>;
  updateProject(userId: string, id: string, patch: ProjectPatch): Promise<Project>;
  deleteProject(userId: string, id: string): Promise<void>;
  countProjects(userId: string): Promise<{ total: number; published: number; archived: number }>;

  // --- technologies ------------------------------------------------------
  listTechnologies(userId: string): Promise<TechnologyWithUsage[]>;
  createTechnology(userId: string, input: TechnologyInput): Promise<Technology>;
  updateTechnology(
    userId: string,
    id: string,
    patch: Partial<TechnologyInput>,
  ): Promise<Technology>;
  deleteTechnology(userId: string, id: string): Promise<void>;
  setProjectTechnologies(userId: string, projectId: string, names: string[]): Promise<void>;
  getProjectTechnologies(userId: string, projectId: string): Promise<Technology[]>;

  // --- evidence ----------------------------------------------------------
  listEvidence(userId: string, filter?: EvidenceFilter): Promise<Evidence[]>;
  getEvidence(userId: string, id: string): Promise<Evidence | null>;
  /**
   * Resolve evidence for a file download. Returns the row when the viewer is
   * the owner, or when the evidence is public AND its project and portfolio are
   * published. Returns null for anything else.
   */
  getEvidenceForAccess(evidenceId: string, viewerId: string | null): Promise<Evidence | null>;
  createEvidence(userId: string, input: EvidenceInput): Promise<Evidence>;
  updateEvidence(userId: string, id: string, patch: Partial<EvidenceInput>): Promise<Evidence>;
  deleteEvidence(userId: string, id: string): Promise<void>;
  countEvidence(userId: string): Promise<number>;

  /** Store an uploaded file. Returns the opaque storage path. */
  saveFile(
    userId: string,
    file: { name: string; mimeType: string; bytes: Uint8Array },
  ): Promise<string>;
  readFile(userId: string, path: string): Promise<StoredFile | null>;
  deleteFile(userId: string, path: string): Promise<void>;

  // --- milestones --------------------------------------------------------
  listMilestones(userId: string, projectId?: string): Promise<Milestone[]>;
  createMilestone(userId: string, input: MilestoneInput): Promise<Milestone>;
  updateMilestone(userId: string, id: string, patch: Partial<MilestoneInput>): Promise<Milestone>;
  deleteMilestone(userId: string, id: string): Promise<void>;

  // --- resume ------------------------------------------------------------
  getResume(userId: string): Promise<Resume>;
  updateResume(userId: string, patch: ResumePatch): Promise<Resume>;

  listEducation(userId: string): Promise<Education[]>;
  createEducation(
    userId: string,
    input: Omit<Education, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Education>;
  updateEducation(userId: string, id: string, patch: Partial<Education>): Promise<Education>;
  deleteEducation(userId: string, id: string): Promise<void>;

  listExperience(userId: string): Promise<Experience[]>;
  createExperience(
    userId: string,
    input: Omit<Experience, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Experience>;
  updateExperience(userId: string, id: string, patch: Partial<Experience>): Promise<Experience>;
  deleteExperience(userId: string, id: string): Promise<void>;

  listCertifications(userId: string): Promise<Certification[]>;
  createCertification(
    userId: string,
    input: Omit<Certification, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Certification>;
  updateCertification(
    userId: string,
    id: string,
    patch: Partial<Certification>,
  ): Promise<Certification>;
  deleteCertification(userId: string, id: string): Promise<void>;

  listAchievements(userId: string): Promise<Achievement[]>;
  createAchievement(
    userId: string,
    input: Omit<Achievement, "id" | "user_id" | "created_at" | "updated_at" | "position">,
  ): Promise<Achievement>;
  updateAchievement(userId: string, id: string, patch: Partial<Achievement>): Promise<Achievement>;
  deleteAchievement(userId: string, id: string): Promise<void>;

  // --- github ------------------------------------------------------------
  getGithubConnection(userId: string): Promise<GithubConnection | null>;
  saveGithubConnection(
    userId: string,
    input: Omit<
      GithubConnection,
      "id" | "user_id" | "connected_at" | "last_synced_at" | "revoked_at"
    >,
  ): Promise<GithubConnection>;
  touchGithubConnection(
    userId: string,
    patch: { last_synced_at?: string; scopes?: string },
  ): Promise<void>;
  deleteGithubConnection(userId: string): Promise<void>;

  // --- activity ----------------------------------------------------------
  listActivity(userId: string, filter?: ActivityFilter): Promise<ActivityEvent[]>;
  recordActivity(
    userId: string,
    input: {
      type: ActivityEvent["type"];
      message: string;
      projectId?: string | null;
      metadata?: Record<string, unknown>;
    },
  ): Promise<ActivityEvent>;

  // --- analytics ---------------------------------------------------------
  recordAnalyticsEvent(input: {
    ownerId: string;
    projectId?: string | null;
    type: AnalyticsEventType;
    path: string;
    referrerHost?: string | null;
    visitorHash?: string | null;
  }): Promise<void>;
  getAnalytics(userId: string, rangeDays: number): Promise<AnalyticsSummary>;

  // --- aggregations ------------------------------------------------------
  getDashboardStats(userId: string): Promise<DashboardStats>;

  // --- public reads ------------------------------------------------------
  getPublicPortfolio(username: string): Promise<PublicPortfolio | null>;
  searchPublicPortfolios(query?: ExploreQuery): Promise<PublicPortfolioCard[]>;
  getPublicProject(
    username: string,
    slug: string,
  ): Promise<{ portfolio: PublicPortfolio; project: ProjectWithCounts } | null>;
}
