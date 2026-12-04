import { z } from "zod";

/**
 * Environment configuration.
 *
 * The app runs in one of two adapter modes:
 *
 *  - `supabase` — real authentication, Postgres and storage. Requires the two
 *    public Supabase values. Row Level Security enforces authorization.
 *  - `demo`     — a fully functional in-memory adapter used when Supabase is
 *    not configured. Every screen is labelled as demo data in the UI.
 *
 * Nothing here is ever imported by client components except the two public
 * Supabase values, which are safe to ship in the browser bundle.
 */

const optionalUrl = z
  .string()
  .trim()
  .refine((value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value), {
    message: "must be an http(s) URL when provided",
  })
  .optional();

const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().trim().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().optional(),
  GITHUB_CLIENT_ID: z.string().trim().optional(),
  GITHUB_CLIENT_SECRET: z.string().trim().optional(),
  GITHUB_OAUTH_SCOPES: z.string().trim().optional(),
  AUTH_SECRET: z.string().trim().optional(),
  TOKEN_ENCRYPTION_KEY: z.string().trim().optional(),
  ADAPTER: z.enum(["demo", "supabase", ""]).optional(),
  ANALYTICS_RETENTION_DAYS: z.string().trim().optional(),
});

export type AdapterKind = "supabase" | "demo";

function clean(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Parse every variable independently.
 *
 * One malformed optional value must disable only its own integration. Parsing
 * the object as a whole would throw away valid Supabase keys, the signing
 * secret and the site URL because an unrelated value had a typo.
 */
const parsedValues: Record<string, unknown> = {};
const invalidKeys: string[] = [];
for (const [key, schema] of Object.entries(envSchema.shape)) {
  const result = schema.safeParse(process.env[key]);
  if (result.success) {
    parsedValues[key] = result.data;
  } else {
    invalidKeys.push(key);
  }
}

// Invalid values are omitted (treated as unset) and named in `invalidEnvKeys`.
const raw = parsedValues as z.infer<typeof envSchema>;

/** Names of provided variables that failed validation; empty when all are valid. */
export const invalidEnvKeys: readonly string[] = invalidKeys;

export const siteUrl = (
  clean(raw.NEXT_PUBLIC_SITE_URL) ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ??
  "http://localhost:3000"
).replace(/\/$/, "");

export const supabaseUrl = clean(raw.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseAnonKey = clean(raw.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const supabaseServiceRoleKey = clean(raw.SUPABASE_SERVICE_ROLE_KEY);

export const githubClientId = clean(raw.GITHUB_CLIENT_ID);
export const githubClientSecret = clean(raw.GITHUB_CLIENT_SECRET);
export const githubScopes = clean(raw.GITHUB_OAUTH_SCOPES) ?? "read:user repo";

export const authSecret = clean(raw.AUTH_SECRET);
export const tokenEncryptionKey = clean(raw.TOKEN_ENCRYPTION_KEY);

export const analyticsRetentionDays = Number(clean(raw.ANALYTICS_RETENTION_DAYS) ?? "90");

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const isGithubConfigured = Boolean(githubClientId && githubClientSecret);
export const isProduction = process.env.NODE_ENV === "production";

/** The adapter actually in use, after applying the explicit override. */
export const adapterKind: AdapterKind =
  raw.ADAPTER === "demo"
    ? "demo"
    : raw.ADAPTER === "supabase"
      ? "supabase"
      : isSupabaseConfigured
        ? "supabase"
        : "demo";

export const isDemoMode = adapterKind === "demo";

/**
 * A stable, non-sensitive identifier for the GitHub OAuth callback. Kept in one
 * place so the authorization request and the token exchange always agree.
 */
export const githubCallbackUrl = `${siteUrl}/api/github/oauth/callback`;
