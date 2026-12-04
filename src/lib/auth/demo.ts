import "server-only";

import { ConflictError, ValidationError } from "@/lib/errors";
import type { SessionUser } from "@/lib/auth/session";
import { slugify } from "@/lib/utils";
import { getDemoDatabase, resetDemoDatabase, type DemoDB } from "@/services/store/demo/database";
import { hashPassword, verifyPassword } from "@/services/store/demo/seed";

export const DEMO_ACCOUNT_EMAIL = "demo@prooffolio.app";
export const DEMO_ACCOUNT_PASSWORD = "prooffolio-demo";

/**
 * Demo-mode credentials.
 *
 * These accounts exist only inside the process memory of the demo adapter.
 * Passwords are hashed with scrypt before storage, exactly as a real account
 * would be; the seeded demo password is published in the UI on purpose because
 * the account is sample content.
 */

function db(): DemoDB {
  return getDemoDatabase();
}

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function findDemoAccountByEmail(email: string) {
  return db().users.find((row) => row.email.toLowerCase() === normaliseEmail(email)) ?? null;
}

async function createDemoAccount(
  email: string,
  password: string,
  displayName: string,
): Promise<SessionUser> {
  if (password.length < 8)
    throw new ValidationError("Use at least 8 characters for your password.");
  if (await findDemoAccountByEmail(email)) {
    throw new ConflictError("An account with that email already exists. Sign in instead.");
  }

  const { randomUUID } = await import("node:crypto");
  const userId = randomUUID();
  const timestamp = new Date().toISOString();

  const base = slugify(displayName) || slugify(email.split("@")[0] ?? "developer") || "developer";
  const taken = new Set(db().profiles.map((row) => row.username));
  let username = base.slice(0, 24) || "developer";
  let suffix = 1;
  while (taken.has(username)) {
    suffix += 1;
    username = `${base.slice(0, 20)}-${suffix}`;
  }

  db().users.push({
    id: userId,
    email: normaliseEmail(email),
    password_hash: hashPassword(password),
    created_at: timestamp,
  });

  db().profiles.push({
    id: userId,
    user_id: userId,
    username,
    display_name: displayName,
    headline: null,
    bio: null,
    location: null,
    website_url: null,
    avatar_url: null,
    is_demo: false,
    created_at: timestamp,
    updated_at: timestamp,
  });

  db().portfolio_settings.push({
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
    created_at: timestamp,
    updated_at: timestamp,
  });

  db().resumes.push({
    id: randomUUID(),
    user_id: userId,
    title: "My Resume",
    template: "classic",
    contact: {
      full_name: displayName,
      email: normaliseEmail(email),
      phone: "",
      location: "",
      website: "",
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
    created_at: timestamp,
    updated_at: timestamp,
  });

  return { id: userId, email: normaliseEmail(email) };
}

export async function registerDemoUser(
  email: string,
  password: string,
  displayName: string,
): Promise<SessionUser> {
  return createDemoAccount(email, password, displayName);
}

export async function authenticateDemoUser(email: string, password: string): Promise<SessionUser> {
  const account = await findDemoAccountByEmail(email);
  // Always run a hash comparison so a missing account and a wrong password are
  // not distinguishable by timing.
  const stored = account?.password_hash ?? hashPassword("placeholder-password-value");
  const valid = verifyPassword(password, stored);
  if (!account || !valid) {
    throw new ValidationError("Email or password is incorrect.");
  }
  return { id: account.id, email: account.email };
}

/** Sign in to the seeded demo workspace that ships with the app. */
export async function authenticateDemoWorkspace(): Promise<SessionUser> {
  return authenticateDemoUser(DEMO_ACCOUNT_EMAIL, DEMO_ACCOUNT_PASSWORD);
}

/** Test helper: rebuild the in-memory database. */
export function resetDemoData(): void {
  resetDemoDatabase();
}
