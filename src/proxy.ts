import type { NextRequest } from "next/server";
import { refreshSupabaseSession } from "@/lib/supabase/middleware";

/**
 * Proxy keeps the Supabase session fresh. It intentionally performs no
 * authorization decisions: every protected page, action and route handler
 * checks the session on the server. Demo mode has no Supabase session, so the
 * call short-circuits.
 */
export async function proxy(request: NextRequest) {
  return refreshSupabaseSession(request);
}

export const config = {
  matcher: [
    /*
     * Skip static files and image optimisation so we never refresh a session
     * for an asset request.
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
