import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  KeyRound,
  ShieldCheck,
  Unplug,
  XCircle,
} from "lucide-react";
import { disconnectGithubAction } from "@/app/actions/github";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { GithubConnection } from "@/lib/types";
import { formatDate, formatRelativeTime } from "@/lib/utils";

export interface GithubConfigStatus {
  clientId: boolean;
  clientSecret: boolean;
  encryptionKey: boolean;
  scopes: string;
  callbackUrl: string;
}

/**
 * GitHub connection panel.
 *
 * In demo mode this is explicitly presented as an integration boundary, not a
 * live connection. Tokens are never rendered: only the fact that they exist and
 * that they are encrypted is shown.
 */
export function GithubCard({
  connection,
  isDemo,
  config,
  sampleRepoCount,
}: {
  connection: GithubConnection | null;
  isDemo: boolean;
  config: GithubConfigStatus;
  sampleRepoCount: number;
}) {
  const configured = config.clientId && config.clientSecret;

  return (
    <section
      aria-labelledby="github-heading"
      className="border-border bg-surface shadow-card rounded-xl border p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="github-heading" className="text-fg text-base font-semibold">
            GitHub
          </h2>
          <p className="text-fg-muted text-sm">
            Import repositories and keep their metadata fresh. GitHub-sourced values stay labelled
            separately from your own writing.
          </p>
        </div>
        <span className="border-border bg-canvas text-accent flex size-8 shrink-0 items-center justify-center rounded-lg border">
          <GitBranch className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-4 space-y-4">
        {isDemo ? (
          <>
            <Alert tone="warning" title="Demo mode: no live GitHub connection">
              Supabase and GitHub credentials are not configured, so OAuth cannot run here. The
              integration boundary is implemented: the repository picker reads a clearly-labelled
              sample catalogue instead of calling GitHub.
            </Alert>
            <ul className="text-fg-muted space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="text-success mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                {sampleRepoCount} sample repositories are available in the project importer.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="text-success mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                Imported values are stored as GitHub-sourced metadata and labelled in the UI.
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="text-fg-subtle mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Listing your real repositories requires OAuth application credentials.
              </li>
            </ul>
            <ButtonLink href="/dashboard/projects/new?tab=import" variant="secondary" size="sm">
              Try the repository importer
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </ButtonLink>
          </>
        ) : connection ? (
          <>
            <div className="border-border bg-canvas flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={connection.login} src={connection.avatar_url} size="md" />
                <div className="min-w-0">
                  <p className="text-fg truncate text-sm font-medium">@{connection.login}</p>
                  <p className="text-fg-subtle truncate text-[11px]">
                    {connection.name ?? "GitHub account"}
                  </p>
                </div>
              </div>
              <span className="border-success/30 bg-success-soft text-success inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                Connected
              </span>
            </div>

            <dl className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="border-border bg-canvas/50 rounded-md border px-2.5 py-2">
                <dt className="text-fg-subtle">Granted scopes</dt>
                <dd className="text-fg-muted mt-0.5 font-mono text-[11px]">
                  {connection.scopes ?? config.scopes}
                </dd>
              </div>
              <div className="border-border bg-canvas/50 rounded-md border px-2.5 py-2">
                <dt className="text-fg-subtle">Connected</dt>
                <dd className="text-fg-muted mt-0.5">{formatDate(connection.connected_at)}</dd>
              </div>
              <div className="border-border bg-canvas/50 rounded-md border px-2.5 py-2">
                <dt className="text-fg-subtle">Last metadata sync</dt>
                <dd className="text-fg-muted mt-0.5">
                  {connection.last_synced_at
                    ? formatRelativeTime(connection.last_synced_at)
                    : "Not synced yet"}
                </dd>
              </div>
              <div className="border-border bg-canvas/50 rounded-md border px-2.5 py-2">
                <dt className="text-fg-subtle">Token storage</dt>
                <dd className="text-fg-muted mt-0.5 inline-flex items-center gap-1">
                  <KeyRound className="size-3" aria-hidden="true" />
                  Encrypted at rest (AES-256-GCM)
                </dd>
              </div>
            </dl>

            <p className="text-fg-subtle text-[11px] leading-relaxed">
              The access token is encrypted before it is stored and is never sent to the browser.
              Refreshing metadata reads only what your token can access.
            </p>

            <ConfirmDialog
              action={disconnectGithubAction}
              title="Disconnect GitHub?"
              description="This deletes the stored encrypted token. Imported projects and their metadata stay in place; refreshing them will require reconnecting."
              confirmLabel="Disconnect GitHub"
              triggerLabel="Disconnect"
              triggerVariant="secondary"
              triggerSize="sm"
              icon={<Unplug className="size-3.5" aria-hidden="true" />}
            />
          </>
        ) : configured ? (
          <>
            <p className="text-fg-muted text-sm">
              Your GitHub account is not connected. Authorizing lets Prooffolio list the
              repositories you can access so you can import one — nothing is imported until you
              choose it.
            </p>
            <div className="border-border bg-canvas/50 text-fg-muted rounded-lg border p-3 text-xs">
              <p className="text-fg flex items-center gap-1.5 font-medium">
                <ShieldCheck className="text-success size-3.5" aria-hidden="true" />
                What will be requested
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Scopes: <code className="font-mono text-[11px]">{config.scopes}</code>
                </li>
                <li>
                  Callback:{" "}
                  <code className="font-mono text-[11px] break-all">{config.callbackUrl}</code>
                </li>
                <li>A random, single-use state parameter protects the callback.</li>
              </ul>
            </div>
            <ButtonLink href="/api/github/oauth/start" size="sm">
              Connect GitHub
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </ButtonLink>
          </>
        ) : (
          <>
            <Alert tone="info" title="GitHub OAuth is not configured">
              Add the three values below to <code className="font-mono text-xs">.env.local</code>,
              then restart the server. The integration is implemented; it only needs credentials.
            </Alert>
            <ul className="space-y-2 text-sm">
              <Requirement
                met={config.clientId}
                label="GITHUB_CLIENT_ID"
                detail="From your GitHub OAuth App."
              />
              <Requirement
                met={config.clientSecret}
                label="GITHUB_CLIENT_SECRET"
                detail="Server-only secret; never exposed to the browser."
              />
              <Requirement
                met={config.encryptionKey}
                label="TOKEN_ENCRYPTION_KEY"
                detail="32 bytes, used to encrypt access tokens at rest."
              />
            </ul>
            <p className="text-fg-subtle text-[11px] leading-relaxed">
              Create an OAuth App at github.com/settings/developers with the callback{" "}
              <code className="font-mono break-all">{config.callbackUrl}</code>.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function Requirement({ met, label, detail }: { met: boolean; label: string; detail: string }) {
  return (
    <li className="border-border bg-canvas/50 flex items-start gap-2 rounded-md border px-2.5 py-2">
      {met ? (
        <CheckCircle2 className="text-success mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <XCircle className="text-warning mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="text-fg font-mono text-[11px]">{label}</p>
        <p className="text-fg-subtle text-[11px] leading-relaxed">{detail}</p>
      </div>
      <span className="text-fg-subtle ml-auto shrink-0 text-[10px] tracking-wider uppercase">
        {met ? "set" : "missing"}
      </span>
    </li>
  );
}
