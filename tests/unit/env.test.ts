import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * `src/lib/env.ts` parses each variable independently. A malformed optional
 * value used to discard the whole object, silently disabling Supabase, the
 * signing secret and the site URL because of one unrelated typo.
 */
describe("environment parsing", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("keeps valid configuration when one optional value is malformed", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "example.com");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key-placeholder");
    vi.stubEnv("AUTH_SECRET", "test-auth-secret");
    vi.stubEnv("ADAPTER", "");
    vi.resetModules();

    const env = await import("@/lib/env");

    expect(env.invalidEnvKeys).toContain("NEXT_PUBLIC_SITE_URL");
    expect(env.siteUrl).toBe("http://localhost:3000");
    expect(env.supabaseUrl).toBe("https://project.supabase.co");
    expect(env.supabaseAnonKey).toBe("anon-key-placeholder");
    expect(env.authSecret).toBe("test-auth-secret");
    expect(env.isSupabaseConfigured).toBe(true);
    expect(env.adapterKind).toBe("supabase");
  });
});
