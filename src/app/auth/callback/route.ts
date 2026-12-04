import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Resolve a post-auth destination without allowing an open redirect.
 *
 * Only same-origin absolute paths are accepted. Protocol-relative values
 * ("//evil.test"), backslash tricks ("/\\evil.test") and values that resolve to
 * another origin all fall back to the dashboard.
 */
function resolveNext(rawNext: string | null, origin: string): URL {
  const fallback = new URL("/dashboard", origin);
  if (!rawNext) return fallback;
  if (!rawNext.startsWith("/") || rawNext.startsWith("//") || rawNext.startsWith("/\\")) {
    return fallback;
  }
  try {
    const target = new URL(rawNext, origin);
    if (target.origin !== new URL(origin).origin) return fallback;
    return target;
  } catch {
    return fallback;
  }
}

/**
 * Supabase auth callback.
 *
 * Handles email confirmation links and password-recovery redirects by
 * exchanging the one-time code for a cookie-bound session. The code is never
 * logged, and every failure path lands on the sign-in screen with a generic
 * marker so no token or account detail leaks into the URL.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const next = resolveNext(url.searchParams.get("next"), origin);

  if (!isSupabaseConfigured) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=callback", origin));
  }

  const client = await createSupabaseServerClient();
  if (!client) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  try {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(new URL("/login?error=callback", origin));
    }
  } catch {
    return NextResponse.redirect(new URL("/login?error=callback", origin));
  }

  return NextResponse.redirect(next);
}
