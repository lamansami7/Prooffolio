import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type {
  Achievement,
  ActivityEvent,
  Certification,
  Education,
  Evidence,
  Experience,
  GithubConnection,
  Milestone,
  PortfolioSettings,
  Profile,
  Project,
  ProjectTechnology,
  Resume,
  Technology,
} from "@/lib/types";
import type { StoredFile } from "@/services/store/types";

/**
 * Demo adapter seed.
 *
 * Everything in this file is fabricated sample content that ships with the app
 * so the interface can be explored without a Supabase project. Every seeded
 * profile carries `is_demo: true` and the UI labels it as demonstration
 * content. No analytics events are seeded: visit numbers only ever reflect
 * real requests made against this server.
 */

export interface DemoUser {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface DemoDB {
  users: DemoUser[];
  profiles: Profile[];
  portfolio_settings: PortfolioSettings[];
  projects: Project[];
  technologies: Technology[];
  project_technologies: ProjectTechnology[];
  evidence: Evidence[];
  milestones: Milestone[];
  education: Education[];
  experience: Experience[];
  certifications: Certification[];
  achievements: Achievement[];
  resumes: Resume[];
  github_connections: GithubConnection[];
  activity_events: ActivityEvent[];
  analytics_events: import("@/lib/types").AnalyticsEvent[];
  files: Map<string, StoredFile>;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, digest] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !digest) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

const NOW = Date.now();
const iso = (daysAgo: number, hoursAgo = 0): string =>
  new Date(NOW - daysAgo * 86_400_000 - hoursAgo * 3_600_000).toISOString();
const dateOnly = (daysAgo: number): string =>
  new Date(NOW - daysAgo * 86_400_000).toISOString().slice(0, 10);

let counter = 0;
/** Deterministic, readable UUIDv4-shaped ids so links stay stable in demo mode. */
export function demoId(): string {
  counter += 1;
  const suffix = counter.toString(16).padStart(12, "0");
  return `00000000-0000-4000-8000-${suffix}`;
}

const OWNER_ID = "11111111-1111-4111-8111-111111111111";

function profile(
  userId: string,
  username: string,
  displayName: string,
  extras: Partial<Profile> = {},
): Profile {
  return {
    id: userId,
    user_id: userId,
    username,
    display_name: displayName,
    headline: null,
    bio: null,
    location: null,
    website_url: null,
    avatar_url: null,
    is_demo: true,
    created_at: iso(120),
    updated_at: iso(2),
    ...extras,
  };
}

function settings(userId: string, extras: Partial<PortfolioSettings> = {}): PortfolioSettings {
  return {
    id: `settings-${userId}`,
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
    created_at: iso(120),
    updated_at: iso(2),
    ...extras,
  };
}

function project(userId: string, data: Partial<Project> & Pick<Project, "name" | "slug">): Project {
  return {
    id: demoId(),
    user_id: userId,
    short_description: "",
    description: "",
    category: "Web application",
    status: "completed",
    repo_url: null,
    repo_full_name: null,
    demo_url: null,
    image_url: null,
    start_date: null,
    completion_date: null,
    challenges: null,
    solutions: null,
    lessons: null,
    future_improvements: null,
    is_public: true,
    is_featured: false,
    source: "manual",
    github_meta: null,
    github_synced_at: null,
    archived_at: null,
    sort_order: 0,
    created_at: iso(90),
    updated_at: iso(5),
    ...data,
  };
}

function milestone(
  userId: string,
  projectId: string,
  title: string,
  status: Milestone["status"],
  daysAgo: number,
  description: string,
  position: number,
): Milestone {
  return {
    id: demoId(),
    user_id: userId,
    project_id: projectId,
    title,
    description,
    status,
    completed_at: status === "completed" ? iso(daysAgo) : null,
    due_on: status === "completed" ? null : dateOnly(-14),
    position,
    evidence_id: null,
    created_at: iso(daysAgo + 10),
    updated_at: iso(daysAgo),
  };
}

function skill(
  userId: string,
  name: string,
  category: string,
  lastUsedDaysAgo: number | null,
  order: number,
): Technology {
  return {
    id: demoId(),
    user_id: userId,
    name,
    category,
    last_used_on: lastUsedDaysAgo === null ? null : dateOnly(lastUsedDaysAgo),
    is_public: true,
    sort_order: order,
    created_at: iso(80),
    updated_at: iso(3),
  };
}

function evidence(
  userId: string,
  data: Partial<Evidence> & Pick<Evidence, "project_id" | "title" | "evidence_type">,
): Evidence {
  return {
    id: demoId(),
    user_id: userId,
    description: null,
    url: null,
    file_path: null,
    file_name: null,
    file_size: null,
    mime_type: null,
    occurred_on: dateOnly(10),
    visibility: "public",
    origin: "user",
    link_verified_at: null,
    created_at: iso(10),
    updated_at: iso(10),
    ...data,
  };
}

function activity(
  userId: string,
  type: ActivityEvent["type"],
  message: string,
  daysAgo: number,
  projectId: string | null = null,
): ActivityEvent {
  return {
    id: demoId(),
    user_id: userId,
    project_id: projectId,
    type,
    message,
    metadata: {},
    created_at: iso(daysAgo),
  };
}

export function seedDatabase(): DemoDB {
  const db: DemoDB = {
    users: [],
    profiles: [],
    portfolio_settings: [],
    projects: [],
    technologies: [],
    project_technologies: [],
    evidence: [],
    milestones: [],
    education: [],
    experience: [],
    certifications: [],
    achievements: [],
    resumes: [],
    github_connections: [],
    activity_events: [],
    analytics_events: [],
    files: new Map<string, StoredFile>(),
  };

  // -------------------------------------------------------------------------
  // Demo workspace owner (sign in with the "demo workspace" button)
  // -------------------------------------------------------------------------
  db.users.push({
    id: OWNER_ID,
    email: "demo@prooffolio.app",
    password_hash: hashPassword("prooffolio-demo"),
    created_at: iso(120),
  });

  db.profiles.push(
    profile(OWNER_ID, "demo", "Jordan Reyes", {
      headline: "Full-stack developer building small, well-tested tools",
      bio: "Self-taught developer moving from support engineering into product work. I learn by shipping, writing tests, and documenting what broke along the way. Currently focused on TypeScript, Postgres and developer tooling.",
      location: "Manchester, UK",
      website_url: "https://example.com",
    }),
  );

  db.portfolio_settings.push(
    settings(OWNER_ID, {
      is_published: true,
      headline: "Full-stack developer, evidence over adjectives",
      about:
        "I build small, well-tested tools and write down what I learned. Every project below links to the repository, the tests, or the notes I kept while building it.",
      show_email: true,
      contact_email: "jordan@example.com",
      seo_title: "Jordan Reyes — Full-stack developer",
      seo_description:
        "Portfolio of Jordan Reyes: TypeScript and Postgres projects with tests, release notes and development write-ups.",
      social_links: {
        linkedin: "https://www.linkedin.com/in/example",
        blog: "https://example.com/notes",
      },
      published_at: iso(14),
    }),
  );

  const ledgerline = project(OWNER_ID, {
    name: "Ledgerline",
    slug: "ledgerline",
    short_description:
      "A personal finance tracker that reconciles bank CSVs and flags duplicate transactions.",
    description:
      "Ledgerline imports CSV exports from three UK banks, normalises them into a double-entry ledger, and surfaces duplicates and uncategorised spending. The interesting problem was reconciliation: two exports of the same account overlap by a few days, so imports must be idempotent without a stable transaction id.",
    category: "Web application",
    status: "completed",
    repo_url: "https://github.com/example/ledgerline",
    demo_url: "https://ledgerline.example.com",
    start_date: dateOnly(180),
    completion_date: dateOnly(60),
    challenges:
      "Bank CSV exports have no stable identifier, so re-importing an overlapping date range duplicated rows. Categories also differed between banks, which made reporting inconsistent.",
    solutions:
      "Built a deterministic fingerprint from date, amount, normalised merchant name and account, stored as a unique index. Imports are idempotent at the database level rather than in application code. Categories are mapped through a per-bank rules table with a manual override.",
    lessons:
      "Constraints in the database beat cleverness in the application. Writing the fingerprint test first saved a week of debugging later.",
    future_improvements:
      "Budget envelopes, a mobile capture flow for receipts, and a proper reconciliation UI for split transactions.",
    is_public: true,
    is_featured: true,
    sort_order: 1,
    created_at: iso(180),
    updated_at: iso(4),
  });

  const signalscope = project(OWNER_ID, {
    name: "Signalscope",
    slug: "signalscope",
    short_description:
      "A lightweight observability dashboard for teams that do not want a full APM suite.",
    description:
      "Signalscope ingests OpenTelemetry spans over OTLP/HTTP, rolls them up into per-route latency percentiles, and renders a dashboard that loads in under a second. Built to answer one question well: which endpoint got slower this week?",
    category: "Developer tooling",
    status: "in_progress",
    repo_url: "https://github.com/example/signalscope",
    demo_url: null,
    start_date: dateOnly(70),
    completion_date: null,
    challenges:
      "Raw spans are far too large to keep. The first design stored every span and ran out of disk in two days of synthetic load.",
    solutions:
      "Downsampling at ingest: spans are aggregated into per-minute buckets with histogram sketches, and raw spans are retained for only 24 hours. Dashboards read the rollups.",
    lessons: "Decide the retention model before the schema. It changes every query you write.",
    future_improvements: "Alerting rules, trace search, and a hosted demo with synthetic traffic.",
    is_public: true,
    is_featured: true,
    sort_order: 2,
    created_at: iso(70),
    updated_at: iso(1, 6),
  });

  const patchwork = project(OWNER_ID, {
    name: "Patchwork CLI",
    slug: "patchwork-cli",
    short_description:
      "A command-line helper that turns a messy branch history into reviewable commits.",
    description:
      "Patchwork inspects a branch, groups changed files by module, and proposes a commit sequence. It never rewrites history without confirmation and prints every command it would run first.",
    category: "Command-line tool",
    status: "completed",
    repo_url: "https://github.com/example/patchwork-cli",
    start_date: dateOnly(300),
    completion_date: dateOnly(210),
    challenges:
      "Grouping heuristics that felt obvious in testing produced unhelpful commits on real repositories.",
    solutions:
      "Replaced the heuristic with an explicit rules file and made the default interactive. Users approve each group before anything is staged.",
    lessons: "A tool that touches git history must be boring, explicit and reversible.",
    is_public: true,
    is_featured: false,
    sort_order: 3,
    created_at: iso(300),
    updated_at: iso(30),
  });

  const studygraph = project(OWNER_ID, {
    name: "StudyGraph",
    slug: "studygraph",
    short_description:
      "Turns lecture notes into a dependency graph of concepts so you can study in the right order.",
    description:
      "An experiment in extracting prerequisite relationships between concepts from course notes. Currently a private prototype: the extraction quality is not good enough to show yet.",
    category: "Machine learning",
    status: "planning",
    repo_url: null,
    start_date: null,
    completion_date: null,
    is_public: false,
    is_featured: false,
    sort_order: 4,
    created_at: iso(20),
    updated_at: iso(2),
  });

  db.projects.push(ledgerline, signalscope, patchwork, studygraph);

  const skills = [
    skill(OWNER_ID, "TypeScript", "Language", 1, 1),
    skill(OWNER_ID, "React", "Frontend", 1, 2),
    skill(OWNER_ID, "Next.js", "Frontend", 2, 3),
    skill(OWNER_ID, "Node.js", "Backend", 4, 4),
    skill(OWNER_ID, "PostgreSQL", "Database", 1, 5),
    skill(OWNER_ID, "SQL", "Database", 3, 6),
    skill(OWNER_ID, "Python", "Language", 12, 7),
    skill(OWNER_ID, "Docker", "Infrastructure", 18, 8),
    skill(OWNER_ID, "Git", "Tools", 0, 9),
    skill(OWNER_ID, "Linux", "Infrastructure", 6, 10),
  ];
  db.technologies.push(...skills);

  const byName = (name: string) => skills.find((item) => item.name === name)!;
  const link = (projectId: string, names: string[]) => {
    for (const name of names) {
      db.project_technologies.push({
        id: demoId(),
        user_id: OWNER_ID,
        project_id: projectId,
        technology_id: byName(name).id,
      });
    }
  };
  link(ledgerline.id, ["TypeScript", "Next.js", "React", "PostgreSQL", "SQL"]);
  link(signalscope.id, ["TypeScript", "React", "Node.js", "PostgreSQL", "Docker"]);
  link(patchwork.id, ["TypeScript", "Node.js", "Git", "Linux"]);
  link(studygraph.id, ["Python", "PostgreSQL"]);

  db.milestones.push(
    milestone(
      OWNER_ID,
      ledgerline.id,
      "Project initialised",
      "completed",
      178,
      "Repository, linting and CI skeleton.",
      1,
    ),
    milestone(
      OWNER_ID,
      ledgerline.id,
      "CSV import pipeline",
      "completed",
      150,
      "Three bank formats normalised into one ledger.",
      2,
    ),
    milestone(
      OWNER_ID,
      ledgerline.id,
      "Duplicate detection",
      "completed",
      120,
      "Deterministic fingerprints plus a unique index.",
      3,
    ),
    milestone(
      OWNER_ID,
      ledgerline.id,
      "Reporting dashboard",
      "completed",
      80,
      "Monthly totals, category breakdown, uncategorised queue.",
      4,
    ),
    milestone(
      OWNER_ID,
      ledgerline.id,
      "Tests and deployment",
      "completed",
      62,
      "78 unit tests, 12 integration tests, deployed on Vercel.",
      5,
    ),
    milestone(
      OWNER_ID,
      signalscope.id,
      "OTLP ingest endpoint",
      "completed",
      60,
      "Accepts protobuf and JSON payloads.",
      1,
    ),
    milestone(
      OWNER_ID,
      signalscope.id,
      "Rollup aggregator",
      "completed",
      40,
      "Per-minute histogram buckets.",
      2,
    ),
    milestone(
      OWNER_ID,
      signalscope.id,
      "Latency dashboard",
      "in_progress",
      12,
      "Route-level p50/p95/p99 with a week comparison.",
      3,
    ),
    milestone(
      OWNER_ID,
      signalscope.id,
      "Load test at 5k spans/s",
      "pending",
      1,
      "Document the retention/throughput trade-off.",
      4,
    ),
    milestone(
      OWNER_ID,
      patchwork.id,
      "First release",
      "completed",
      215,
      "Published to npm as a beta.",
      1,
    ),
    milestone(
      OWNER_ID,
      studygraph.id,
      "Feasibility spike",
      "in_progress",
      3,
      "Evaluating concept extraction approaches.",
      1,
    ),
  );

  const testReport = evidence(OWNER_ID, {
    project_id: ledgerline.id,
    title: "Test report — 78 unit / 12 integration tests",
    description:
      "Output of `npm test` after the final refactor. Includes the reconciliation cases that originally failed.",
    evidence_type: "test_report",
    url: "https://github.com/example/ledgerline/actions/runs/123456789",
    occurred_on: dateOnly(62),
  });

  const release = evidence(OWNER_ID, {
    project_id: patchwork.id,
    title: "v0.4.0 release notes",
    description:
      "Interactive mode, a rules file, and a dry-run flag that prints every git command first.",
    evidence_type: "release",
    url: "https://github.com/example/patchwork-cli/releases/tag/v0.4.0",
    occurred_on: dateOnly(215),
  });

  const demoLink = evidence(OWNER_ID, {
    project_id: ledgerline.id,
    title: "Live demo (sample data)",
    description: "Deployed on Vercel with a read-only sample account. No real bank data is loaded.",
    evidence_type: "demo",
    url: "https://ledgerline.example.com",
    occurred_on: dateOnly(61),
  });

  const architectureNote = evidence(OWNER_ID, {
    project_id: signalscope.id,
    title: "Ingest architecture note",
    description:
      "Why spans are downsampled at ingest, and the histogram sketch format used for the rollups.",
    evidence_type: "documentation",
    url: "https://github.com/example/signalscope/blob/main/docs/ingest.md",
    occurred_on: dateOnly(38),
  });

  const deployNote = evidence(OWNER_ID, {
    project_id: signalscope.id,
    title: "Staging deployment",
    description:
      "Deployed on Fly.io behind a rate limiter. Ingest limited to 500 requests/min per key.",
    evidence_type: "deployment",
    url: "https://signalscope-staging.example.com",
    occurred_on: dateOnly(20),
  });

  const privateNote = evidence(OWNER_ID, {
    project_id: studygraph.id,
    title: "Extraction quality log",
    description:
      "Private working notes: precision is roughly 0.6 on the test set, which is not good enough to publish.",
    evidence_type: "note",
    visibility: "private",
    occurred_on: dateOnly(4),
  });

  db.evidence.push(testReport, release, demoLink, architectureNote, deployNote, privateNote);

  db.milestones[4]!.evidence_id = testReport.id;
  db.milestones[9]!.evidence_id = release.id;

  db.education.push({
    id: demoId(),
    user_id: OWNER_ID,
    institution: "Manchester Metropolitan University",
    degree: "BSc (Hons) Computer Science",
    field: "Computer Science",
    start_year: 2019,
    end_year: 2022,
    grade: "First class",
    description: "Dissertation on incremental consistency checking for small distributed caches.",
    is_public: true,
    position: 1,
    created_at: iso(400),
    updated_at: iso(200),
  });

  db.experience.push(
    {
      id: demoId(),
      user_id: OWNER_ID,
      company: "Northwind Support",
      title: "Support Engineer",
      location: "Manchester, UK",
      start_date: dateOnly(900),
      end_date: dateOnly(300),
      is_current: false,
      description:
        "Debugged production incidents across a Node.js and Postgres stack. Wrote the first internal runbooks and an incident dashboard still in use.",
      is_public: true,
      position: 1,
      created_at: iso(900),
      updated_at: iso(300),
    },
    {
      id: demoId(),
      user_id: OWNER_ID,
      company: "Freelance",
      title: "Web Developer",
      location: "Remote",
      start_date: dateOnly(300),
      end_date: null,
      is_current: true,
      description:
        "Build small Next.js applications and internal tools for two long-term clients. Responsible for schema design, deployment and handover documentation.",
      is_public: true,
      position: 2,
      created_at: iso(300),
      updated_at: iso(10),
    },
  );

  db.certifications.push({
    id: demoId(),
    user_id: OWNER_ID,
    name: "AWS Certified Cloud Practitioner",
    issuer: "Amazon Web Services",
    issued_on: dateOnly(420),
    expires_on: dateOnly(-310),
    credential_url: "https://www.credly.com/",
    credential_id: "DEMO-0000",
    is_public: true,
    position: 1,
    created_at: iso(420),
    updated_at: iso(420),
  });

  db.achievements.push({
    id: demoId(),
    user_id: OWNER_ID,
    title: "Finalist — North West Student Hackathon",
    description:
      "Built a timetable optimiser in 36 hours with a team of three; placed in the top five.",
    achieved_on: dateOnly(500),
    url: null,
    is_public: true,
    position: 1,
    created_at: iso(500),
    updated_at: iso(500),
  });

  db.resumes.push({
    id: `resume-${OWNER_ID}`,
    user_id: OWNER_ID,
    title: "Full-stack developer — 2026",
    template: "classic",
    contact: {
      full_name: "Jordan Reyes",
      email: "jordan@example.com",
      phone: "+44 7700 900000",
      location: "Manchester, UK",
      website: "https://example.com",
      github: "https://github.com/example",
      linkedin: "https://www.linkedin.com/in/example",
    },
    summary:
      "Full-stack developer with two years of production support experience and a portfolio of shipped TypeScript and Postgres tools. Comfortable owning a feature from schema design through deployment, testing and documentation.",
    section_order: [
      "summary",
      "experience",
      "projects",
      "skills",
      "education",
      "certifications",
      "achievements",
    ],
    included_project_ids: [ledgerline.id, signalscope.id, patchwork.id],
    is_default: true,
    created_at: iso(100),
    updated_at: iso(3),
  });

  db.activity_events.push(
    activity(OWNER_ID, "project_created", "Created project Ledgerline", 180, ledgerline.id),
    activity(
      OWNER_ID,
      "milestone_completed",
      "Completed milestone “Duplicate detection” in Ledgerline",
      120,
      ledgerline.id,
    ),
    activity(
      OWNER_ID,
      "evidence_added",
      "Added evidence “Test report — 78 unit / 12 integration tests”",
      62,
      ledgerline.id,
    ),
    activity(OWNER_ID, "project_created", "Created project Signalscope", 70, signalscope.id),
    activity(
      OWNER_ID,
      "milestone_completed",
      "Completed milestone “Rollup aggregator” in Signalscope",
      40,
      signalscope.id,
    ),
    activity(
      OWNER_ID,
      "evidence_added",
      "Added evidence “Ingest architecture note”",
      38,
      signalscope.id,
    ),
    activity(OWNER_ID, "project_published", "Published portfolio", 14, null),
    activity(OWNER_ID, "project_updated", "Updated project Signalscope", 1, signalscope.id),
  );

  // -------------------------------------------------------------------------
  // Explore directory: additional labelled demo portfolios
  // -------------------------------------------------------------------------
  const directory: {
    id: string;
    email: string;
    username: string;
    name: string;
    headline: string;
    about: string;
    location: string;
    skills: [string, string][];
    projects: {
      name: string;
      description: string;
      category: string;
      status: Project["status"];
      tech: string[];
    }[];
  }[] = [
    {
      id: "22222222-2222-4222-8222-222222222222",
      email: "amara@example.com",
      username: "amara-osei",
      name: "Amara Osei",
      headline: "Frontend engineer focused on accessible interfaces",
      about:
        "I build interfaces that work with a keyboard, a screen reader and a slow connection. Most of my work is design systems and accessibility tooling.",
      location: "Accra, Ghana",
      skills: [
        ["TypeScript", "Language"],
        ["React", "Frontend"],
        ["Next.js", "Frontend"],
        ["Tailwind CSS", "Frontend"],
        ["Accessibility", "Frontend"],
      ],
      projects: [
        {
          name: "A11y Audit Kit",
          description:
            "A small CLI that runs a focused accessibility checklist over local HTML and reports violations with fix suggestions.",
          category: "Developer tooling",
          status: "completed",
          tech: ["TypeScript", "Node.js", "Accessibility"],
        },
        {
          name: "Kinetic Type",
          description:
            "An experimental type scale generator that previews rhythm and contrast before you commit to tokens.",
          category: "Design tool",
          status: "in_progress",
          tech: ["React", "TypeScript", "Tailwind CSS"],
        },
      ],
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      email: "liam@example.com",
      username: "liam-chen",
      name: "Liam Chen",
      headline: "Data engineer who likes boring pipelines",
      about:
        "I move data between systems without losing rows. Interested in lineage, idempotent jobs and the unglamorous parts of analytics.",
      location: "Vancouver, Canada",
      skills: [
        ["Python", "Language"],
        ["SQL", "Database"],
        ["PostgreSQL", "Database"],
        ["Docker", "Infrastructure"],
        ["Machine Learning", "Data"],
      ],
      projects: [
        {
          name: "Streamforge",
          description:
            "A Kafka-to-Postgres loader with exactly-once semantics for small teams, plus a replay command for backfills.",
          category: "Data engineering",
          status: "completed",
          tech: ["Python", "PostgreSQL", "Docker"],
        },
        {
          name: "CityPulse",
          description:
            "Notebook-to-dashboard pipeline for open city transport data, rebuilt nightly with dbt models.",
          category: "Data engineering",
          status: "completed",
          tech: ["Python", "SQL", "PostgreSQL"],
        },
      ],
    },
    {
      id: "44444444-4444-4444-8444-444444444444",
      email: "sofia@example.com",
      username: "sofia-marques",
      name: "Sofia Marques",
      headline: "Backend engineer, distributed systems, boring reliability",
      about:
        "I work on queueing and consistency problems. I write about the failure modes I hit rather than the frameworks I used.",
      location: "Lisbon, Portugal",
      skills: [
        ["Go", "Language"],
        ["PostgreSQL", "Database"],
        ["Docker", "Infrastructure"],
        ["Linux", "Infrastructure"],
        ["Distributed systems", "Backend"],
      ],
      projects: [
        {
          name: "Queuewise",
          description:
            "A Postgres-backed job queue with visibility timeouts, retries and a dead-letter view.",
          category: "Backend service",
          status: "completed",
          tech: ["Go", "PostgreSQL", "Linux"],
        },
        {
          name: "Ledger API",
          description:
            "Append-only double-entry ledger API with balance snapshots and idempotent transfers.",
          category: "Backend service",
          status: "in_progress",
          tech: ["Go", "PostgreSQL", "Docker"],
        },
      ],
    },
  ];

  for (const entry of directory) {
    db.users.push({
      id: entry.id,
      email: entry.email,
      password_hash: hashPassword(randomBytes(24).toString("hex")),
      created_at: iso(200),
    });

    db.profiles.push(
      profile(entry.id, entry.username, entry.name, {
        headline: entry.headline,
        bio: entry.about,
        location: entry.location,
      }),
    );

    db.portfolio_settings.push(
      settings(entry.id, {
        is_published: true,
        headline: entry.headline,
        about: entry.about,
        seo_title: `${entry.name} — ${entry.headline}`,
        seo_description: entry.about,
        published_at: iso(30),
      }),
    );

    const entrySkills = entry.skills.map(([name, category], index) =>
      skill(entry.id, name, category, index + 2, index + 1),
    );
    db.technologies.push(...entrySkills);

    entry.projects.forEach((item, index) => {
      const created = project(entry.id, {
        name: item.name,
        slug: item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        short_description: item.description,
        description: `${item.description}\n\nBuilt and maintained as a solo project. The repository contains setup notes and the decisions that shaped the current design.`,
        category: item.category,
        status: item.status,
        is_featured: index === 0,
        sort_order: index + 1,
        created_at: iso(150 - index * 20),
        updated_at: iso(12 - index * 4),
      });
      db.projects.push(created);

      for (const techName of item.tech) {
        const tech = entrySkills.find((candidate) => candidate.name === techName);
        if (tech) {
          db.project_technologies.push({
            id: demoId(),
            user_id: entry.id,
            project_id: created.id,
            technology_id: tech.id,
          });
        }
      }

      db.milestones.push(
        milestone(
          entry.id,
          created.id,
          "Repository and CI",
          "completed",
          100 - index * 10,
          "Linting, tests and a deploy pipeline.",
          1,
        ),
        milestone(
          entry.id,
          created.id,
          "Core feature complete",
          item.status === "completed" ? "completed" : "in_progress",
          40 - index * 5,
          "The main workflow works end to end.",
          2,
        ),
      );

      db.evidence.push(
        evidence(entry.id, {
          project_id: created.id,
          title: "Repository",
          description: "Source, tests and setup notes.",
          evidence_type: "documentation",
          url: `https://github.com/example/${created.slug}`,
          occurred_on: dateOnly(30),
        }),
      );
    });

    db.activity_events.push(
      activity(
        entry.id,
        "project_created",
        `Created project ${entry.projects[0]!.name}`,
        150,
        null,
      ),
      activity(entry.id, "project_published", "Published portfolio", 30, null),
    );
  }

  return db;
}
