import "server-only";

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { AppError, RateLimitError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";

/** First hop of the proxy chain. Falls back to the platform-agnostic header. */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Reject cross-site mutations.
 *
 * Server Actions have their own origin check, but the JSON route handlers used
 * for analytics and uploads must verify this explicitly.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    // Compare scheme, host and port. Host alone would accept a plain-http page
    // posting to the https endpoint. The forwarded protocol is what the browser
    // actually used, so this keeps working behind a TLS-terminating proxy even
    // when NEXT_PUBLIC_SITE_URL is unset or still points at localhost.
    const parsed = new URL(origin);
    const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const expectedProtocol = forwarded ? `${forwarded}:` : request.nextUrl.protocol;
    return parsed.host === host && parsed.protocol === expectedProtocol;
  } catch {
    return false;
  }
}

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { error: message, ...extra },
    { status, headers: { "cache-control": "no-store" } },
  );
}

export function fromAppError(error: unknown) {
  if (error instanceof RateLimitError) {
    return jsonError(error.message, 429);
  }
  if (error instanceof AppError) {
    return jsonError(error.message, error.status);
  }
  return jsonError("Something went wrong. Please try again.", 500);
}

export function enforceRateLimit(
  request: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number,
): void {
  const key = `${bucket}:${getClientIp(request)}`;
  const result = rateLimit(key, limit, windowMs);
  if (!result.ok) {
    throw new RateLimitError(
      `Too many requests. Try again in ${result.retryAfterSeconds} seconds.`,
    );
  }
}
