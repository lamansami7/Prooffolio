import { beforeEach, describe, expect, it } from "vitest";
import {
  DEMO_ACCOUNT_EMAIL,
  authenticateDemoUser,
  authenticateDemoWorkspace,
  registerDemoUser,
} from "@/lib/auth/demo";
import { getDemoDatabase, resetDemoDatabase } from "@/services/store/demo/database";

beforeEach(() => {
  resetDemoDatabase();
});

describe("demo authentication", () => {
  it("registers a user with a profile, settings and a default resume", async () => {
    const session = await registerDemoUser(
      "new.person@example.com",
      "correct-horse-battery",
      "New Person",
    );
    const db = getDemoDatabase();

    expect(
      db.users.some((row) => row.id === session.id && row.email === "new.person@example.com"),
    ).toBe(true);

    const profile = db.profiles.find((row) => row.user_id === session.id);
    expect(profile?.display_name).toBe("New Person");
    expect(profile?.username).toBe("new-person");
    expect(profile?.is_demo).toBe(false);

    expect(
      db.portfolio_settings.some((row) => row.user_id === session.id && !row.is_published),
    ).toBe(true);
    expect(db.resumes.some((row) => row.user_id === session.id && row.is_default)).toBe(true);
  });

  it("hashes passwords instead of storing them", async () => {
    const session = await registerDemoUser("hash@example.com", "my-secret-password", "Hash Test");
    const account = getDemoDatabase().users.find((row) => row.id === session.id);
    expect(account?.password_hash).toContain("scrypt:");
    expect(account?.password_hash).not.toContain("my-secret-password");
  });

  it("rejects a duplicate email", async () => {
    await registerDemoUser("dup@example.com", "a-long-password", "First");
    await expect(registerDemoUser("dup@example.com", "a-long-password", "Second")).rejects.toThrow(
      /already exists/i,
    );
  });

  it("rejects short passwords and invalid input", async () => {
    await expect(registerDemoUser("short@example.com", "short", "Short")).rejects.toThrow(
      /8 characters/i,
    );
  });

  it("authenticates with the correct password only", async () => {
    await registerDemoUser("login@example.com", "correct-password", "Login Test");
    await expect(authenticateDemoUser("login@example.com", "wrong-password")).rejects.toThrow(
      /incorrect/i,
    );
    await expect(authenticateDemoUser("missing@example.com", "correct-password")).rejects.toThrow(
      /incorrect/i,
    );

    const session = await authenticateDemoUser("LOGIN@example.com", "correct-password");
    expect(session.email).toBe("login@example.com");
  });

  it("signs in to the seeded demo workspace", async () => {
    const session = await authenticateDemoWorkspace();
    expect(session.email).toBe(DEMO_ACCOUNT_EMAIL);
    expect(session.id).toBe("11111111-1111-4111-8111-111111111111");
  });

  it("refuses to sign in to another user's account with the demo password", async () => {
    await registerDemoUser("someone@example.com", "another-password", "Someone");
    await expect(authenticateDemoUser("someone@example.com", "prooffolio-demo")).rejects.toThrow();
  });
});
