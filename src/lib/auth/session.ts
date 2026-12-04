import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ConfigurationError } from "@/lib/errors";
import { authSecret, isDemoMode, isProduction } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDemoDatabase } from "@/services/store/demo/database";

export interface SessionUser {
  id: string;
  email: string;
}

const COOKIE_NAME = "pf_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

function sessionSecret(): string {
  if (authSecret) return authSecret;
  if (isProduction && isDemoMode) {
    throw new ConfigurationError(
      "Demo mode needs AUTH_SECRET in production. Set a 32+ character secret before signing in.",
    );
  }
  return "prooffolio-local-development-secret-do-not-use-in-production";
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function encode(user: SessionUser): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: user.id, email: user.email, iat: Date.now() }),
    "utf8",
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decode(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const provided = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (provided.length !== wanted.length || !timingSafeEqual(provided, wanted)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid?: unknown;
      email?: unknown;
      iat?: unknown;
    };
    if (typeof parsed.uid !== "string" || typeof parsed.email !== "string") return null;
    if (typeof parsed.iat !== "number") return null;
    if (Date.now() - parsed.iat > SESSION_TTL_SECONDS * 1000) return null;
    return { id: parsed.uid, email: parsed.email };
  } catch {
    return null;
  }
}

/** Persist a demo-mode session. Only used by the demo adapter. */
export async function establishDemoSession(user: SessionUser): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, encode(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearDemoSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/**
 * Resolve the signed-in user.
 *
 * Supabase mode asks the auth server (never a client-supplied id); demo mode
 * verifies the HMAC-signed cookie and confirms the account still exists. A
 * failure of any kind resolves to `null` rather than throwing.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (isDemoMode) {
    const store = await cookies();
    const user = decode(store.get(COOKIE_NAME)?.value);
    if (!user) return null;
    const db = getDemoDatabase();
    const account = db.users.find((row) => row.id === user.id);
    return account ? { id: account.id, email: account.email } : null;
  }

  try {
    const client = await createSupabaseServerClient();
    if (!client) return null;
    const { data, error } = await client.auth.getUser();
    if (error || !data.user?.email) return null;
    return { id: data.user.id, email: data.user.email };
  } catch {
    return null;
  }
}

/** Server-side guard for protected pages. Redirects rather than rendering. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Guard for server actions: throws instead of redirecting. */
export async function requireUserAction(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const { UnauthorizedError } = await import("@/lib/errors");
    throw new UnauthorizedError();
  }
  return user;
}
