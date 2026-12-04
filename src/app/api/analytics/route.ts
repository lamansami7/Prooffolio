import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authSecret } from "@/lib/env";
import { enforceRateLimit, fromAppError, isSameOrigin, jsonError } from "@/lib/http";
import { ConfigurationError } from "@/lib/errors";
import { getDataStore } from "@/services/store";
import { hostFromUrl } from "@/lib/utils";

/**
 * Salt used only when AUTH_SECRET is not configured (typically local Supabase
 * mode). It is random per process rather than a constant, so visitor hashes are
 * not reproducible across deployments.
 */
const fallbackSalt = randomBytes(16).toString("hex");

const bodySchema = z.object({
  username: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-zA-Z0-9-]+$/, "Invalid username"),
  projectSlug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9-]*$/, "Invalid project")
    .nullable()
    .optional(),
  path: z.string().trim().min(1).max(300).startsWith("/"),
});

/**
 * Public analytics ingestion.
 *
 * Only views of content that is genuinely published are recorded: the server
 * re-resolves the portfolio (or project) through the same visibility rules the
 * page uses, so a forged request cannot create events for private content.
 *
 * Privacy: the raw IP address, user agent and any identifier are never stored.
 * A visitor hash is a SHA-256 of `ip | user agent | UTC day | server secret`,
 * truncated to 32 hex characters — it rotates every day and cannot be reversed
 * or linked across days.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) {
      return jsonError("Cross-origin analytics requests are not allowed.", 403);
    }
    enforceRateLimit(request, "analytics", 90, 60_000);

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Invalid request body.", 400);
    }

    const parsed = bodySchema.safeParse(payload);
    if (!parsed.success) {
      return jsonError("Invalid analytics payload.", 422);
    }

    const store = await getDataStore();
    const { username, projectSlug, path } = parsed.data;

    let ownerId: string;
    let projectId: string | null = null;

    if (projectSlug) {
      const resolved = await store.getPublicProject(username, projectSlug);
      if (!resolved) return jsonError("Portfolio not found.", 404);
      ownerId = resolved.portfolio.profile.user_id;
      projectId = resolved.project.id;
    } else {
      const portfolio = await store.getPublicPortfolio(username);
      if (!portfolio) return jsonError("Portfolio not found.", 404);
      ownerId = portfolio.profile.user_id;
    }

    const referer = request.headers.get("referer");
    const referrerHost = referer ? hostFromUrl(referer) : null;
    const visitorHash = hashVisitor(request);

    try {
      await store.recordAnalyticsEvent({
        ownerId,
        projectId,
        type: projectId ? "project_view" : "portfolio_view",
        path,
        referrerHost,
        visitorHash,
      });
    } catch (error) {
      if (error instanceof ConfigurationError) {
        // Analytics is optional: without a service-role key the app keeps
        // working and no numbers are recorded. The dashboard explains this.
        return NextResponse.json(
          { ok: false, recorded: false },
          { status: 202, headers: { "cache-control": "no-store" } },
        );
      }
      throw error;
    }

    return NextResponse.json(
      { ok: true, recorded: true },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return fromAppError(error);
  }
}

function hashVisitor(request: NextRequest): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  const userAgent = request.headers.get("user-agent") ?? "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const secret = authSecret ?? fallbackSalt;
  return createHash("sha256")
    .update(`${ip}|${userAgent}|${day}|${secret}`)
    .digest("hex")
    .slice(0, 32);
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
