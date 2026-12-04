import "server-only";

import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth/session";
import { siteUrl } from "@/lib/env";
import { exchangeOAuthCode, fetchGitHubUser } from "@/lib/github/client";
import { encryptToken } from "@/lib/github/crypto";
import { callbackUrl, consumeOAuthState, requireGithubConfig } from "@/lib/github/oauth";
import { getDataStore } from "@/services/store";

/**
 * GitHub OAuth callback.
 *
 * Order matters: the state cookie is validated and cleared first, then the code
 * is exchanged, then the token is encrypted and stored. Failure redirects carry
 * a short code only — never an error message, token or account detail.
 */
export async function GET(request: NextRequest) {
  const settingsUrl = (status: string) => new URL(`/dashboard/settings?github=${status}`, siteUrl);

  const user = await getSessionUser();
  if (!user) return Response.redirect(new URL("/login", siteUrl), 302);

  const url = new URL(request.url);
  if (url.searchParams.get("error")) {
    return Response.redirect(settingsUrl("denied"), 302);
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code) {
    return Response.redirect(settingsUrl("error"), 302);
  }

  try {
    await consumeOAuthState(state);
    const { clientId, clientSecret } = requireGithubConfig();
    const token = await exchangeOAuthCode(clientId, clientSecret, code, callbackUrl());
    if (!token.access_token) {
      return Response.redirect(settingsUrl("error"), 302);
    }

    const githubUser = await fetchGitHubUser(token.access_token);
    const store = await getDataStore();

    await store.saveGithubConnection(user.id, {
      github_user_id: githubUser.id,
      login: githubUser.login,
      avatar_url: githubUser.avatar_url,
      name: githubUser.name,
      scopes: token.scope ?? null,
      token_cipher: encryptToken(token.access_token),
    });

    try {
      await store.recordActivity(user.id, {
        type: "github_connected",
        message: `Connected GitHub as ${githubUser.login}`,
      });
    } catch {
      // Activity logging is non-critical.
    }

    revalidatePath("/dashboard/settings");
    return Response.redirect(settingsUrl("connected"), 302);
  } catch {
    return Response.redirect(settingsUrl("error"), 302);
  }
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
