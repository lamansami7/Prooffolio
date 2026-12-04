import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

/**
 * Request-scoped Supabase client bound to the caller's auth cookies.
 *
 * Every query it makes runs as the signed-in user, so Row Level Security is
 * enforced by Postgres rather than by application code.
 *
 * Returns `null` when Supabase is not configured, which is what puts the app
 * into the labelled demo adapter.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  if (!supabaseUrl || !supabaseAnonKey) return null;

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies. The proxy refreshes
          // sessions before render, so failure here is expected and harmless.
        }
      },
    },
  });
}
