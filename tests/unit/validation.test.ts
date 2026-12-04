import { describe, expect, it } from "vitest";
import { signUpSchema } from "@/lib/validation/auth";
import { usernameSchema } from "@/lib/validation/common";
import {
  educationSchema,
  evidenceSchema,
  experienceSchema,
  milestoneSchema,
  portfolioSettingsSchema,
  projectSchema,
  resumeSchema,
  technologySchema,
} from "@/lib/validation/schemas";

describe("signUpSchema", () => {
  it("accepts a valid registration", () => {
    const result = signUpSchema.safeParse({
      displayName: "Jordan Reyes",
      email: "jordan@example.com",
      password: "a-good-password",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short passwords and invalid emails", () => {
    const result = signUpSchema.safeParse({
      displayName: "Jordan",
      email: "not-an-email",
      password: "short",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0]);
      expect(fields).toContain("email");
      expect(fields).toContain("password");
    }
  });

  it("normalises email whitespace and case through validators", () => {
    const result = signUpSchema.safeParse({
      displayName: "A",
      email: "  User@Example.COM ",
      password: "long-enough-password",
    });
    expect(result.success).toBe(true);
  });
});

describe("usernameSchema", () => {
  it("lowercases and accepts valid usernames", () => {
    const result = usernameSchema.safeParse("  Amara-Osei ");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("amara-osei");
  });

  it.each(["ab", "-leading", "trailing-", "space here", "under_score", "a".repeat(31)])(
    "rejects %s",
    (value) => {
      expect(usernameSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("projectSchema", () => {
  const base = {
    name: "Ledgerline",
    shortDescription: "Reconciles bank CSV exports into a double-entry ledger.",
    category: "Web application",
    status: "completed",
  };

  it("accepts a minimal project and applies defaults", () => {
    const result = projectSchema.safeParse(base);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isPublic).toBe(false);
      expect(result.data.isFeatured).toBe(false);
      expect(result.data.technologies).toEqual([]);
      expect(result.data.description).toBeNull();
    }
  });

  it("rejects a completion date before the start date", () => {
    const result = projectSchema.safeParse({
      ...base,
      startDate: "2026-05-01",
      completionDate: "2026-01-01",
    });
    expect(result.success).toBe(false);
  });

  it("rejects javascript: URLs for repository and demo links", () => {
    const result = projectSchema.safeParse({ ...base, repoUrl: "javascript:alert(1)" });
    expect(result.success).toBe(false);
  });

  it("rejects an empty short description", () => {
    expect(projectSchema.safeParse({ ...base, shortDescription: "" }).success).toBe(false);
  });
});

describe("evidenceSchema", () => {
  it("accepts a note without a URL", () => {
    const result = evidenceSchema.safeParse({
      projectId: "11111111-1111-4111-8111-111111111111",
      title: "Retro notes",
      evidenceType: "note",
      visibility: "private",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown evidence type", () => {
    const result = evidenceSchema.safeParse({
      projectId: "11111111-1111-4111-8111-111111111111",
      title: "Something",
      evidenceType: "screenshot ",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a non-UUID project id", () => {
    const result = evidenceSchema.safeParse({
      projectId: "not-a-uuid",
      title: "Test report",
      evidenceType: "test_report",
    });
    expect(result.success).toBe(false);
  });
});

describe("other schemas", () => {
  it("technology names are required", () => {
    expect(technologySchema.safeParse({ name: "", category: "Language" }).success).toBe(false);
    expect(technologySchema.safeParse({ name: "TypeScript" }).success).toBe(true);
  });

  it("milestones require a project and title", () => {
    expect(milestoneSchema.safeParse({ projectId: "x", title: "y" }).success).toBe(false);
  });

  it("experience requires an end date unless current", () => {
    expect(
      experienceSchema.safeParse({
        company: "Acme",
        title: "Engineer",
        startDate: "2024-01-01",
        isCurrent: false,
      }).success,
    ).toBe(false);
    expect(
      experienceSchema.safeParse({
        company: "Acme",
        title: "Engineer",
        startDate: "2024-01-01",
        isCurrent: true,
      }).success,
    ).toBe(true);
  });

  it("education validates year ordering", () => {
    expect(
      educationSchema.safeParse({
        institution: "University",
        degree: "BSc",
        startYear: "2020",
        endYear: "2019",
      }).success,
    ).toBe(false);
  });

  it("resume template is restricted to known values", () => {
    expect(resumeSchema.safeParse({ title: "CV", template: "fancy" }).success).toBe(false);
    expect(resumeSchema.safeParse({ title: "CV", template: "modern" }).success).toBe(true);
  });

  it("portfolio settings reject a malformed contact email", () => {
    expect(portfolioSettingsSchema.safeParse({ contactEmail: "nope" }).success).toBe(false);
    expect(portfolioSettingsSchema.safeParse({ contactEmail: "me@example.com" }).success).toBe(
      true,
    );
  });
});
