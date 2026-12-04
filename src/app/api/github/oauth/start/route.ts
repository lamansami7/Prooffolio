import "server-only";

import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { githubConfigured, buildAuthorizeUrl, createOAuthState } from "@/lib/github/oauth";

/**
 * Start the GitHub OAuth flow.
 *
 * Requires a signed-in user, a configured OAuth app, and issues a single-use
 * state value stored in an httpOnly cookie. The client secret never leaves the
 * server and the resulting token is encrypted before storage.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  if (!githubConfigured()) {
    redirect("/dashboard/settings?github=unconfigured");
  }

  const state = await createOAuthState();
  return Response.redirect(buildAuthorizeUrl(state), 302);
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
