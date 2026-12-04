import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseServiceRoleKey, supabaseUrl } from "@/lib/env";

let cached: SupabaseClient | null = null;

/**
 * Service-role client. This bypasses Row Level Security, so it is only ever
 * used by server code that performs its own authorization checks:
 *
 *  - recording public portfolio analytics (after verifying the portfolio is
 *    published).
 *
 * It currently has no other callers; do not add one without a matching
 * authorization check.
 *
 * It must never be imported from a client component. The `server-only` import
 * makes that a build error rather than a runtime leak.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseServiceRoleKey) return null;
  cached ??= createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
