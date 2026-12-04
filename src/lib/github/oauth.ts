import "server-only";

import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ConfigurationError, ForbiddenError } from "@/lib/errors";
import {
  githubCallbackUrl,
  githubClientId,
  githubClientSecret,
  githubScopes,
  isProduction,
} from "@/lib/env";

const STATE_COOKIE = "pf_gh_state";
const STATE_TTL_SECONDS = 60 * 10;

/**
 * GitHub OAuth with a double-checked state parameter.
 *
 * The state value is random, single-use and stored in an httpOnly cookie. The
 * callback compares it in constant time and clears it before doing anything
 * else, which blocks login-CSRF and replay attempts.
 */

export function githubConfigured(): boolean {
  return Boolean(githubClientId && githubClientSecret);
}

export function requireGithubConfig(): { clientId: string; clientSecret: string } {
  if (!githubClientId || !githubClientSecret) {
    throw new ConfigurationError(
      "GitHub is not configured. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to enable a live connection.",
    );
  }
  return { clientId: githubClientId, clientSecret: githubClientSecret };
}

export async function createOAuthState(): Promise<string> {
  const state = randomBytes(32).toString("base64url");
  const store = await cookies();
  store.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: STATE_TTL_SECONDS,
  });
  return state;
}

export async function consumeOAuthState(returned: string | null): Promise<void> {
  const store = await cookies();
  const expected = store.get(STATE_COOKIE)?.value;
  store.delete(STATE_COOKIE);

  if (!returned || !expected) {
    throw new ForbiddenError(
      "The GitHub authorization request expired. Start the connection again.",
    );
  }

  const provided = Buffer.from(returned);
  const wanted = Buffer.from(expected);
  if (provided.length !== wanted.length || !timingSafeEqual(provided, wanted)) {
    throw new ForbiddenError(
      "The GitHub authorization state did not match. Start the connection again.",
    );
  }
}

export function buildAuthorizeUrl(state: string): string {
  const { clientId } = requireGithubConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: githubCallbackUrl,
    scope: githubScopes,
    state,
    allow_signup: "false",
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export function callbackUrl(): string {
  return githubCallbackUrl;
}
