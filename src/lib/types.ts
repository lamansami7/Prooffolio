/**
 * Domain types.
 *
 * Field names intentionally mirror the PostgreSQL column names defined in
 * `supabase/migrations`. Keeping one spelling across the database, the data
 * adapter and the UI removes an entire class of mapping bugs.
 *
 * Every record that belongs to a user carries `user_id`; every adapter filters
 * on it, and Row Level Security enforces the same rule in Postgres.
 */

export type AdapterKind = "supabase" | "demo";

export type ProjectStatus = "planning" | "in_progress" | "completed" | "archived";

export type MilestoneStatus = "pending" | "in_progress" | "completed";

export type Visibility = "private" | "public";

export type EvidenceType =
  | "screenshot"
  | "documentation"
  | "test_report"
  | "release"
  | "demo"
  | "note"
  | "deployment";

export type EvidenceOrigin = "user" | "github";

export type ProjectSource = "manual" | "github";

export type ResumeTemplate = "classic" | "modern" | "compact";

export type ActivityType =
  | "project_created"
  | "project_updated"
  | "project_published"
  | "project_unpublished"
  | "project_archived"
  | "project_deleted"
  | "evidence_added"
  | "evidence_removed"
  | "milestone_completed"
  | "milestone_created"
  | "github_connected"
  | "github_disconnected"
  | "github_refreshed"
  | "portfolio_published"
  | "portfolio_unpublished"
  | "resume_updated"
  | "technology_added";

export interface Timestamped {
  created_at: string;
  updated_at: string;
}

export interface Owned {
  id: string;
  user_id: string;
}

export interface Profile extends Owned, Timestamped {
  username: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  website_url: string | null;
  avatar_url: string | null;
  /** Seeded demo accounts are flagged so the UI never presents them as real people. */
  is_demo: boolean;
}

/** Metadata retrieved from the GitHub REST API. Never edited by the user. */
export interface GithubRepoMeta {
  full_name: string;
  description: string | null;
  html_url: string;
  default_branch: string;
  stars: number;
  forks: number;
  open_issues: number;
  language: string | null;
  languages: string[];
  topics: string[];
  updated_at: string;
  pushed_at: string | null;
  homepage: string | null;
  private: boolean;
  archived: boolean;
  license: string | null;
}

export interface Project extends Owned, Timestamped {
  name: string;
  slug: string;
  short_description: string;
  description: string;
  category: string;
  status: ProjectStatus;
  repo_url: string | null;
  repo_full_name: string | null;
  demo_url: string | null;
  image_url: string | null;
  start_date: string | null;
  completion_date: string | null;
  challenges: string | null;
  solutions: string | null;
  lessons: string | null;
  future_improvements: string | null;
  is_public: boolean;
  is_featured: boolean;
  source: ProjectSource;
  github_meta: GithubRepoMeta | null;
  /** Set when the user imported the project; useful for refresh diagnostics. */
  github_synced_at: string | null;
  archived_at: string | null;
  /** The status an archived project had before it was archived. */
  archived_from_status?: ProjectStatus | null;
  sort_order: number;
}

export interface Technology extends Owned, Timestamped {
  name: string;
  category: string;
  /** Date the user last worked with the technology. Optional, user-provided. */
  last_used_on: string | null;
  is_public: boolean;
  sort_order: number;
}

export interface Evidence extends Owned, Timestamped {
  project_id: string;
  title: string;
  description: string | null;
  evidence_type: EvidenceType;
  url: string | null;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  mime_type: string | null;
  occurred_on: string;
  visibility: Visibility;
  origin: EvidenceOrigin;
  /** `true` once the linked target was actually fetched and validated. */
  link_verified_at: string | null;
}

export interface Milestone extends Owned, Timestamped {
  project_id: string;
  title: string;
  description: string | null;
  status: MilestoneStatus;
  completed_at: string | null;
  due_on: string | null;
  position: number;
  evidence_id: string | null;
}

export interface Education extends Owned, Timestamped {
  institution: string;
  degree: string;
  field: string | null;
  start_year: number | null;
  end_year: number | null;
  grade: string | null;
  description: string | null;
  is_public: boolean;
  position: number;
}

export interface Experience extends Owned, Timestamped {
  company: string;
  title: string;
  location: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  is_public: boolean;
  position: number;
}

export interface Certification extends Owned, Timestamped {
  name: string;
  issuer: string;
  issued_on: string | null;
  expires_on: string | null;
  credential_url: string | null;
  credential_id: string | null;
  is_public: boolean;
  position: number;
}

export interface Achievement extends Owned, Timestamped {
  title: string;
  description: string | null;
  achieved_on: string | null;
  url: string | null;
  is_public: boolean;
  position: number;
}

export interface ResumeContact {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  github: string;
  linkedin: string;
}

export type ResumeSection =
  | "summary"
  | "experience"
  | "projects"
  | "skills"
  | "education"
  | "certifications"
  | "achievements";

export interface Resume extends Owned, Timestamped {
  title: string;
  template: ResumeTemplate;
  contact: ResumeContact;
  summary: string | null;
  section_order: ResumeSection[];
  included_project_ids: string[];
  is_default: boolean;
}

export interface GithubConnection extends Owned {
  github_user_id: number;
  login: string;
  avatar_url: string | null;
  name: string | null;
  scopes: string | null;
  /** Ciphertext — never returned to the browser, never logged. */
  token_cipher: string;
  connected_at: string;
  last_synced_at: string | null;
  revoked_at: string | null;
}

export interface SocialLinks {
  linkedin?: string;
  x?: string;
  bluesky?: string;
  dribbble?: string;
  blog?: string;
  custom?: { label: string; url: string }[];
}

export interface PortfolioSettings extends Owned, Timestamped {
  is_published: boolean;
  headline: string | null;
  about: string | null;
  show_about: boolean;
  show_email: boolean;
  contact_email: string | null;
  show_education: boolean;
  show_experience: boolean;
  show_certifications: boolean;
  show_achievements: boolean;
  show_skills: boolean;
  show_milestones: boolean;
  show_github: boolean;
  /**
   * GitHub login from the owner's connection, resolved by the public settings
   * view. Null unless the portfolio is published, a connection exists and
   * `show_github` is enabled. Never stored on this table.
   */
  github_login?: string | null;
  seo_title: string | null;
  seo_description: string | null;
  social_links: SocialLinks;
  published_at: string | null;
}

export type AnalyticsEventType = "portfolio_view" | "project_view";

export interface AnalyticsEvent {
  id: string;
  owner_id: string;
  event_type: AnalyticsEventType;
  project_id: string | null;
  path: string;
  referrer_host: string | null;
  /** Salted, rotating hash. No IP address, cookie or user agent is stored. */
  visitor_hash: string | null;
  created_at: string;
}

export interface ActivityEvent extends Owned {
  project_id: string | null;
  type: ActivityType;
  message: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

/** A project joined with the viewer-facing extras needed by list screens. */
export interface ProjectWithCounts extends Project {
  technology_names: string[];
  evidence_count: number;
  milestone_total: number;
  milestone_completed: number;
}

export interface PublicPortfolio {
  profile: Profile;
  settings: PortfolioSettings;
  skills: Technology[];
  projects: ProjectWithCounts[];
  evidence: Evidence[];
  milestones: Milestone[];
  education: Education[];
  experience: Experience[];
  certifications: Certification[];
  achievements: Achievement[];
}

/** Lightweight summary used by the Explore directory. */
export interface PublicPortfolioCard {
  profile: Profile;
  headline: string | null;
  technologies: string[];
  project_count: number;
  featured: { name: string; slug: string; category: string; short_description: string }[];
  updated_at: string;
}

export interface ProjectTechnology extends Owned {
  project_id: string;
  technology_id: string;
}

export interface DashboardStats {
  projectTotal: number;
  projectPublished: number;
  projectArchived: number;
  technologiesUsed: number;
  milestonesCompleted: number;
  milestonesTotal: number;
  evidenceTotal: number;
  portfolioViews: number;
  projectViews: number;
  resumeCount: number;
}

export interface ProjectInput {
  name: string;
  short_description: string;
  description?: string;
  category: string;
  status?: ProjectStatus;
  repo_url?: string | null;
  demo_url?: string | null;
  image_url?: string | null;
  start_date?: string | null;
  completion_date?: string | null;
  challenges?: string | null;
  solutions?: string | null;
  lessons?: string | null;
  future_improvements?: string | null;
  is_public?: boolean;
  is_featured?: boolean;
  source?: ProjectSource;
  github_meta?: GithubRepoMeta | null;
  technologies?: string[];
}

export type ProjectPatch = Partial<ProjectInput> & {
  archived_at?: string | null;
  archived_from_status?: ProjectStatus | null;
};

export interface TechnologyInput {
  name: string;
  category?: string;
  last_used_on?: string | null;
  is_public?: boolean;
}

export interface EvidenceInput {
  project_id: string;
  title: string;
  description?: string | null;
  evidence_type: EvidenceType;
  url?: string | null;
  file_path?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  mime_type?: string | null;
  occurred_on?: string;
  visibility?: Visibility;
  origin?: EvidenceOrigin;
}

export interface MilestoneInput {
  project_id: string;
  title: string;
  description?: string | null;
  status?: MilestoneStatus;
  due_on?: string | null;
  evidence_id?: string | null;
}

export interface ResumePatch {
  title?: string;
  template?: ResumeTemplate;
  contact?: Partial<ResumeContact>;
  summary?: string | null;
  section_order?: ResumeSection[];
  included_project_ids?: string[];
}

/** Aggregated analytics for a date range. Only counts events that exist. */
export interface AnalyticsSummary {
  rangeDays: number;
  portfolioViews: number;
  projectViews: number;
  uniqueVisitors: number;
  daily: { date: string; portfolio: number; project: number }[];
  topProjects: { project_id: string; name: string; views: number }[];
  referrers: { host: string; views: number }[];
  firstRecordedAt: string | null;
  retentionDays: number;
}

export interface ImportedRepoInput {
  repo: GithubRepoMeta;
  name: string;
  short_description: string;
  category: string;
  status: ProjectStatus;
  technologies: string[];
}
