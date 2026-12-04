import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { seedDatabase, type DemoDB } from "@/services/store/demo/seed";
import { demoStoreFor, type DemoStore } from "@/services/store/demo/store";

const OWNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "99999999-9999-4999-8999-999999999999";

let db: DemoDB;
let store: DemoStore;

beforeEach(async () => {
  db = seedDatabase();
  store = demoStoreFor(db);
  await store.createProfile({
    user_id: OTHER,
    username: "other-tester",
    display_name: "Other Tester",
  });
});

describe("ownership isolation", () => {
  it("never returns another user's project", async () => {
    const project = await store.createProject(OWNER, {
      name: "Owner only",
      short_description: "A private project belonging to the seeded owner.",
      category: "Web application",
    });

    expect((await store.listProjects(OWNER)).some((row) => row.id === project.id)).toBe(true);
    expect(await store.listProjects(OTHER)).toHaveLength(0);
    expect(await store.getProject(OTHER, project.id)).toBeNull();
  });

  it("refuses updates and deletes from a different user", async () => {
    const project = await store.createProject(OWNER, {
      name: "Guarded",
      short_description: "Only the owner may change this project.",
      category: "Web application",
    });

    await expect(
      store.updateProject(OTHER, project.id, { name: "Hijacked" }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(store.deleteProject(OTHER, project.id)).rejects.toBeInstanceOf(NotFoundError);
    expect((await store.getProject(OWNER, project.id))?.name).toBe("Guarded");
  });

  it("refuses to attach evidence to a project owned by someone else", async () => {
    const project = await store.createProject(OWNER, {
      name: "Evidence target",
      short_description: "Evidence must not cross account boundaries.",
      category: "Web application",
    });

    await expect(
      store.createEvidence(OTHER, {
        project_id: project.id,
        title: "Forged",
        evidence_type: "note",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("keeps usernames unique", async () => {
    await expect(
      store.createProfile({
        user_id: randomUUID(),
        username: "other-tester",
        display_name: "Clone",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("projects", () => {
  it("creates a project with safe defaults and a unique slug", async () => {
    const first = await store.createProject(OWNER, {
      name: "Ledgerline",
      short_description: "A duplicate name should get a suffixed slug.",
      category: "Web application",
    });
    const second = await store.createProject(OWNER, {
      name: "Ledgerline",
      short_description: "Another project with the same name.",
      category: "Web application",
    });

    expect(first.slug).toBe("ledgerline-2");
    expect(second.slug).toBe("ledgerline-3");
    expect(second.is_public).toBe(false);
    expect(second.status).toBe("planning");
    expect(second.github_meta).toBeNull();
  });

  it("filters, searches and sorts", async () => {
    const all = await store.listProjects(OWNER, { sort: "updated" });
    expect(all.length).toBeGreaterThan(0);

    const completed = await store.listProjects(OWNER, { status: "completed" });
    expect(completed.every((row) => row.status === "completed")).toBe(true);

    const search = await store.listProjects(OWNER, { search: "signalscope" });
    expect(search.map((row) => row.name)).toEqual(["Signalscope"]);

    const byTech = await store.listProjects(OWNER, { technology: "PostgreSQL" });
    expect(byTech.every((row) => row.technology_names.includes("PostgreSQL"))).toBe(true);
  });

  it("excludes archived projects unless asked", async () => {
    const project = await store.createProject(OWNER, {
      name: "Retired",
      short_description: "Will be archived in this test.",
      category: "Web application",
    });
    await store.updateProject(OWNER, project.id, { status: "archived" });

    const visible = await store.listProjects(OWNER, {});
    expect(visible.some((row) => row.id === project.id)).toBe(false);

    const archived = await store.listProjects(OWNER, { status: "archived" });
    expect(archived.some((row) => row.id === project.id)).toBe(true);
  });

  it("decides public visibility from is_public, status and archived_at together", async () => {
    const privateProject = await store.createProject(OWNER, {
      name: "Hidden work",
      short_description: "Not published to the portfolio.",
      category: "Web application",
      is_public: false,
    });
    const publicProject = await store.createProject(OWNER, {
      name: "Open work",
      short_description: "Published to the portfolio.",
      category: "Web application",
      is_public: true,
      status: "completed",
    });

    const portfolio = await store.getPublicPortfolio("demo");
    expect(portfolio).not.toBeNull();
    const ids = portfolio!.projects.map((row) => row.id);
    expect(ids).not.toContain(privateProject.id);
    expect(ids).toContain(publicProject.id);

    // Archiving a public project removes it from the public view as well.
    await store.updateProject(OWNER, publicProject.id, { status: "archived" });
    const after = await store.getPublicPortfolio("demo");
    expect(after!.projects.map((row) => row.id)).not.toContain(publicProject.id);
  });

  it("deletes related evidence, milestones and joins", async () => {
    const project = await store.createProject(OWNER, {
      name: "Disposable",
      short_description: "Will be deleted with all related records.",
      category: "Web application",
      technologies: ["TypeScript"],
    });
    await store.createEvidence(OWNER, {
      project_id: project.id,
      title: "Temporary",
      evidence_type: "note",
    });
    await store.createMilestone(OWNER, { project_id: project.id, title: "Temp milestone" });

    await store.deleteProject(OWNER, project.id);

    expect(db.evidence.some((row) => row.project_id === project.id)).toBe(false);
    expect(db.milestones.some((row) => row.project_id === project.id)).toBe(false);
    expect(db.project_technologies.some((row) => row.project_id === project.id)).toBe(false);
  });
});

describe("public portfolio privacy", () => {
  it("returns null for an unpublished portfolio", async () => {
    expect(await store.getPublicPortfolio("other-tester")).toBeNull();
  });

  it("only exposes public evidence on public projects", async () => {
    const hiddenProject = await store.createProject(OWNER, {
      name: "Private project",
      short_description: "Private project used to test evidence exposure.",
      category: "Web application",
      is_public: false,
    });
    const publicEvidence = await store.createEvidence(OWNER, {
      project_id: hiddenProject.id,
      title: "Looks public",
      evidence_type: "note",
      visibility: "public",
    });

    const portfolio = await store.getPublicPortfolio("demo");
    expect(portfolio!.evidence.some((row) => row.id === publicEvidence.id)).toBe(false);
  });

  it("hides private evidence even on a public project", async () => {
    const publicProject = await store.createProject(OWNER, {
      name: "Visible project",
      short_description: "Public project carrying one private note.",
      category: "Web application",
      is_public: true,
      status: "completed",
    });
    const privateNote = await store.createEvidence(OWNER, {
      project_id: publicProject.id,
      title: "Internal note",
      evidence_type: "note",
      visibility: "private",
    });

    const portfolio = await store.getPublicPortfolio("demo");
    expect(portfolio!.evidence.some((row) => row.id === privateNote.id)).toBe(false);
  });

  it("gates file access by ownership and visibility", async () => {
    const project = await store.createProject(OWNER, {
      name: "Access control",
      short_description: "Exercises evidence file access rules.",
      category: "Web application",
      is_public: false,
    });
    const privateEvidence = await store.createEvidence(OWNER, {
      project_id: project.id,
      title: "Private attachment",
      evidence_type: "documentation",
      visibility: "private",
    });
    const publicEvidenceOnPrivateProject = await store.createEvidence(OWNER, {
      project_id: project.id,
      title: "Public attachment",
      evidence_type: "documentation",
      visibility: "public",
    });

    expect(await store.getEvidenceForAccess(privateEvidence.id, null)).toBeNull();
    expect(await store.getEvidenceForAccess(privateEvidence.id, OTHER)).toBeNull();
    expect(await store.getEvidenceForAccess(publicEvidenceOnPrivateProject.id, null)).toBeNull();
    expect((await store.getEvidenceForAccess(privateEvidence.id, OWNER))?.id).toBe(
      privateEvidence.id,
    );

    await store.updateProject(OWNER, project.id, { is_public: true, status: "completed" });
    expect((await store.getEvidenceForAccess(publicEvidenceOnPrivateProject.id, null))?.id).toBe(
      publicEvidenceOnPrivateProject.id,
    );
    expect(await store.getEvidenceForAccess(privateEvidence.id, null)).toBeNull();
  });

  it("respects section visibility settings", async () => {
    await store.updatePortfolioSettings(OWNER, { show_skills: false, show_education: false });
    const portfolio = await store.getPublicPortfolio("demo");
    expect(portfolio!.skills).toEqual([]);
    expect(portfolio!.education).toEqual([]);
  });

  it("never exposes another user's portfolio through the slug", async () => {
    const mine = await store.getPublicPortfolio("amara-osei");
    expect(mine!.profile.user_id).not.toBe(OWNER);
    expect(mine!.projects.every((row) => row.user_id === mine!.profile.user_id)).toBe(true);
  });
});

describe("skills and projects", () => {
  it("rejects duplicate technology names", async () => {
    await expect(store.createTechnology(OWNER, { name: "TypeScript" })).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it("creates missing technologies when linking them to a project", async () => {
    const project = await store.createProject(OWNER, {
      name: "Linking test",
      short_description: "Technologies are created on demand.",
      category: "Web application",
    });
    await store.setProjectTechnologies(OWNER, project.id, ["Elixir", "TypeScript"]);

    const linked = await store.getProjectTechnologies(OWNER, project.id);
    expect(linked.map((row) => row.name).sort()).toEqual(["Elixir", "TypeScript"]);
    expect(db.technologies.some((row) => row.user_id === OWNER && row.name === "Elixir")).toBe(
      true,
    );
  });

  it("counts project usage per technology", async () => {
    const skills = await store.listTechnologies(OWNER);
    const typescript = skills.find((row) => row.name === "TypeScript");
    expect(typescript?.project_count).toBeGreaterThan(0);
    expect(typescript?.project_names.length).toBe(typescript?.project_count);
  });
});

describe("milestones", () => {
  it("sets and clears completion timestamps", async () => {
    const milestone = await store.createMilestone(OWNER, {
      project_id: db.projects.find((row) => row.name === "Ledgerline")!.id,
      title: "Write the migration",
    });
    expect(milestone.completed_at).toBeNull();

    const completed = await store.updateMilestone(OWNER, milestone.id, { status: "completed" });
    expect(completed.completed_at).not.toBeNull();

    const reopened = await store.updateMilestone(OWNER, milestone.id, { status: "in_progress" });
    expect(reopened.completed_at).toBeNull();
  });

  it("only shows milestones publicly when the setting allows it", async () => {
    const before = await store.getPublicPortfolio("demo");
    expect(before!.milestones.length).toBeGreaterThan(0);

    await store.updatePortfolioSettings(OWNER, { show_milestones: false });
    const after = await store.getPublicPortfolio("demo");
    expect(after!.milestones).toEqual([]);
    expect(after!.projects.every((row) => row.milestone_total === 0)).toBe(true);
  });
});

describe("analytics", () => {
  it("aggregates only recorded events", async () => {
    const empty = await store.getAnalytics(OWNER, 30);
    expect(empty.portfolioViews).toBe(0);
    expect(empty.daily).toHaveLength(30);
    expect(empty.firstRecordedAt).toBeNull();

    const project = db.projects.find((row) => row.name === "Signalscope")!;
    await store.recordAnalyticsEvent({
      ownerId: OWNER,
      type: "portfolio_view",
      path: "/u/demo",
      referrerHost: "google.com",
      visitorHash: "aaa",
    });
    await store.recordAnalyticsEvent({
      ownerId: OWNER,
      type: "portfolio_view",
      path: "/u/demo",
      referrerHost: "google.com",
      visitorHash: "aaa",
    });
    await store.recordAnalyticsEvent({
      ownerId: OWNER,
      type: "project_view",
      projectId: project.id,
      path: "/u/demo/signalscope",
      visitorHash: "bbb",
    });

    const summary = await store.getAnalytics(OWNER, 30);
    expect(summary.portfolioViews).toBe(2);
    expect(summary.projectViews).toBe(1);
    expect(summary.uniqueVisitors).toBe(2);
    expect(summary.topProjects[0]?.name).toBe("Signalscope");
    expect(summary.referrers).toEqual([
      { host: "google.com", views: 2 },
      { host: "Direct", views: 1 },
    ]);
    expect(summary.firstRecordedAt).not.toBeNull();
    expect(summary.retentionDays).toBeGreaterThan(0);
  });

  it("does not leak analytics across owners", async () => {
    await store.recordAnalyticsEvent({
      ownerId: OWNER,
      type: "portfolio_view",
      path: "/u/demo",
    });
    const other = await store.getAnalytics(OTHER, 30);
    expect(other.portfolioViews).toBe(0);
  });
});

describe("resume and dashboard", () => {
  it("creates a default resume for a new user", async () => {
    const resume = await store.getResume(OTHER);
    expect(resume.is_default).toBe(true);
    expect(resume.section_order).toContain("projects");
    expect(await store.getResume(OTHER)).toBe(resume);
  });

  it("reflects real counts in dashboard stats", async () => {
    const before = await store.getDashboardStats(OWNER);
    await store.createProject(OWNER, {
      name: "Counted",
      short_description: "Adds one to the project total.",
      category: "Web application",
      is_public: true,
      status: "completed",
    });
    const after = await store.getDashboardStats(OWNER);
    expect(after.projectTotal).toBe(before.projectTotal + 1);
    expect(after.projectPublished).toBe(before.projectPublished + 1);
  });

  it("lists only published portfolios in Explore and filters by technology", async () => {
    await store.updatePortfolioSettings(OWNER, { is_published: false });
    const results = await store.searchPublicPortfolios({});
    expect(results.some((row) => row.profile.username === "demo")).toBe(false);

    const filtered = await store.searchPublicPortfolios({ technology: "Python" });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((row) => row.technologies.includes("Python"))).toBe(true);
  });
});
