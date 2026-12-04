import type { Metadata } from "next";
import {
  CheckCircle2,
  Database,
  KeyRound,
  ShieldCheck,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import { GithubCard, type GithubConfigStatus } from "@/components/settings/github-card";
import { PortfolioSettingsForm } from "@/components/settings/portfolio-settings-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import {
  adapterKind,
  analyticsRetentionDays,
  authSecret,
  githubCallbackUrl,
  githubClientId,
  githubClientSecret,
  githubScopes,
  isDemoMode,
  isSupabaseConfigured,
  siteUrl,
  supabaseServiceRoleKey,
  tokenEncryptionKey,
} from "@/lib/env";
import { MOCK_REPOSITORIES } from "@/lib/github/mock";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const { profile, store } = await ensureProfile(user);

  const [settings, connection, counts] = await Promise.all([
    store.getPortfolioSettings(user.id),
    store.getGithubConnection(user.id),
    store.countProjects(user.id),
  ]);

  const githubConfig: GithubConfigStatus = {
    clientId: Boolean(githubClientId),
    clientSecret: Boolean(githubClientSecret),
    encryptionKey: Boolean(tokenEncryptionKey),
    scopes: githubScopes,
    callbackUrl: githubCallbackUrl,
  };

  const environment = [
    {
      label: "Data adapter",
      ok: adapterKind === "supabase",
      value:
        adapterKind === "supabase"
          ? "Supabase — Postgres, Auth and Storage"
          : "In-memory demo adapter (data resets on restart)",
    },
    {
      label: "Supabase project",
      ok: isSupabaseConfigured,
      value: isSupabaseConfigured
        ? "Configured — server-side sessions and Row Level Security"
        : "Not configured — add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY",
    },
    {
      label: "Analytics writes",
      ok: Boolean(supabaseServiceRoleKey) || isDemoMode,
      value: isDemoMode
        ? "Not required in demo mode — views are recorded in memory"
        : supabaseServiceRoleKey
          ? "Service-role key present on the server only"
          : "SUPABASE_SERVICE_ROLE_KEY absent — views are not persisted in Supabase mode",
    },
    {
      label: "Session signing secret",
      ok: Boolean(authSecret) || !isDemoMode,
      value: authSecret
        ? "AUTH_SECRET set (value never displayed)"
        : isDemoMode
          ? "Using the local development fallback — set AUTH_SECRET before deploying"
          : "Not used in Supabase mode; sessions come from Supabase Auth",
    },
    {
      label: "GitHub OAuth app",
      ok: githubConfig.clientId && githubConfig.clientSecret,
      value:
        githubConfig.clientId && githubConfig.clientSecret
          ? "Configured — live repository import available"
          : "Not configured — sample repositories only",
    },
    {
      label: "Token encryption key",
      ok: Boolean(tokenEncryptionKey),
      value: tokenEncryptionKey
        ? "TOKEN_ENCRYPTION_KEY set (32-byte AES-256-GCM key)"
        : "Missing — connecting GitHub will fail until a key is set",
    },
  ] as const;

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your profile, what your portfolio exposes, and the integrations this deployment can actually use. Nothing on this page is enabled by pretending."
      />

      {isDemoMode ? (
        <Alert tone="warning" title="Demo mode is active">
          No Supabase credentials were found, so accounts and data live in the in-memory adapter.
          Every feature on this page works, but changes reset when the server restarts. Set the
          Supabase values in <code className="font-mono text-xs">.env.local</code> to switch to
          persistent storage.
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <ProfileForm profile={profile} />
        <GithubCard
          connection={connection}
          isDemo={isDemoMode}
          config={githubConfig}
          sampleRepoCount={MOCK_REPOSITORIES.length}
        />
      </div>

      <PortfolioSettingsForm
        settings={settings}
        profile={profile}
        publicProjectCount={counts.published}
      />

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <section
          aria-labelledby="environment-heading"
          className="border-border bg-surface shadow-card rounded-xl border p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 id="environment-heading" className="text-fg text-base font-semibold">
                Environment status
              </h2>
              <p className="text-fg-muted text-sm">
                What this deployment is actually running. Values are never displayed — only whether
                they are present.
              </p>
            </div>
            <span className="border-border bg-canvas text-accent flex size-8 shrink-0 items-center justify-center rounded-lg border">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
            </span>
          </div>

          <dl className="divide-border mt-4 divide-y">
            {environment.map((item) => (
              <div key={item.label} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <dt className="text-fg text-sm">{item.label}</dt>
                  <dd className="text-fg-muted mt-0.5 text-xs leading-relaxed">{item.value}</dd>
                </div>
                <span
                  className={
                    item.ok
                      ? "text-success inline-flex shrink-0 items-center gap-1 text-[11px] font-medium"
                      : "text-warning inline-flex shrink-0 items-center gap-1 text-[11px] font-medium"
                  }
                >
                  {item.ok ? (
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                  ) : (
                    <XCircle className="size-3" aria-hidden="true" />
                  )}
                  {item.ok ? "ready" : "missing"}
                </span>
              </div>
            ))}
          </dl>

          <div className="border-border bg-canvas/50 text-fg-subtle mt-4 flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <Database className="size-3" aria-hidden="true" />
              {adapterKind === "supabase" ? "Postgres" : "In-memory"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="size-3" aria-hidden="true" />
              Analytics retained {analyticsRetentionDays} days
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3" aria-hidden="true" />
              Public URL: {siteUrl}/u/{profile.username}
            </span>
          </div>
        </section>

        <section
          aria-labelledby="security-heading"
          className="border-border bg-surface shadow-card rounded-xl border p-5"
        >
          <div className="space-y-1">
            <h2 id="security-heading" className="text-fg text-base font-semibold">
              How your data is protected
            </h2>
            <p className="text-fg-muted text-sm">
              These guarantees are enforced on the server, not by hiding buttons in the interface.
            </p>
          </div>
          <ul className="text-fg-muted mt-4 space-y-2.5 text-xs leading-relaxed">
            {[
              "Every dashboard page, action and route handler resolves the session on the server before touching data.",
              "In Supabase mode, Row Level Security policies decide access; every write is additionally scoped to your user id.",
              "A public page requires the portfolio to be published and the individual record to be marked public.",
              "Uploads are capped at 10 MB with an allowlist of file types; SVG is rejected because it can carry script.",
              "GitHub tokens are encrypted with AES-256-GCM before storage and never sent to the browser.",
              "Your email is never shown unless you enable it and provide an address.",
              "Sign-in, sign-up, password reset and analytics ingestion are rate limited.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <ShieldCheck className="text-success mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
