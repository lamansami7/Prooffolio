import "server-only";

import { isDemoMode, isSupabaseConfigured } from "@/lib/env";
import { ConfigurationError } from "@/lib/errors";
import { createDemoStore } from "@/services/store/demo/store";
import type { DataStore } from "@/services/store/types";

/**
 * Resolve the data adapter for the current request.
 *
 * Supabase mode is used whenever credentials are present (or explicitly forced).
 * Demo mode is a real, functional adapter — not a mock in the UI — so every
 * screen, form and authorization check exercises the same code either way.
 *
 * The Supabase modules are imported lazily so a demo deployment never evaluates
 * server-only Supabase code paths.
 */
export async function getDataStore(): Promise<DataStore> {
  if (!isDemoMode) {
    if (!isSupabaseConfigured) {
      // Never silently fall back to the in-memory adapter while the UI claims to
      // be in Supabase mode: that would look persistent and lose real data.
      throw new ConfigurationError(
        "Supabase is selected but NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing. Set them, or use ADAPTER=demo for the sample workspace.",
      );
    }
    const [{ createSupabaseServerClient }, { createSupabaseStore }] = await Promise.all([
      import("@/lib/supabase/server"),
      import("@/services/store/supabase/store"),
    ]);
    const client = await createSupabaseServerClient();
    if (!client) {
      throw new ConfigurationError(
        "Could not create a Supabase client for this request. Check the project URL and anon key.",
      );
    }
    return createSupabaseStore(client);
  }
  return createDemoStore();
}

export type { DataStore };
