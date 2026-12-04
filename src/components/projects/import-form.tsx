import {
  GitBranch,
  KeyRound,
  Star,
  GitFork,
  Lock,
  ExternalLink,
  RefreshCw,
  Search,
} from "lucide-react";
import Link from "next/link";
import { importRepositoryAction } from "@/app/actions/github";
import { PROJECT_CATEGORIES } from "@/components/projects/project-form";
import { Alert } from "@/components/ui/alert";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { ConfigurationError } from "@/lib/errors";
import { isDemoMode, isGithubConfigured } from "@/lib/env";
import { decryptToken } from "@/lib/github/crypto";
import { GitHubError, listRepositories } from "@/lib/github/client";
import { MOCK_GITHUB_LOGIN, MOCK_REPOSITORIES } from "@/lib/github/mock";
import type { GithubRepoMeta } from "@/lib/types";
import { formatRelativeTime, pluralize } from "@/lib/utils";
import { getDataStore } from "@/services/store";

/**
 * Repository picker.
 *
 * Demo mode lists clearly-labelled sample repositories. Live mode lists the
 * repositories the connected token can actually access; the token never leaves
 * the server.
 */
export async function ImportForm({ query }: { query?: string }) {
  const user = await requireUser();
  const store = await getDataStore();

  let repos: GithubRepoMeta[] = [];
  let connectionLogin: string | null = null;
  let error: string | null = null;
  let truncated = false;

  if (isDemoMode) {
    repos = MOCK_REPOSITORIES;
    connectionLogin = MOCK_GITHUB_LOGIN;
  } else {
    const connection = await store.getGithubConnection(user.id);
    if (!connection || connection.revoked_at) {
      return (
        <div className="max-w-3xl space-y-4">
          <Alert tone="info" title="GitHub is not connected">
            Connect your GitHub account to list the repositories you are authorised to access. Only
            the permissions needed to read your profile and repositories are requested.
          </Alert>
          <EmptyState
            icon={<GitBranch className="size-5" aria-hidden="true" />}
            title="No GitHub connection yet"
            description="Prooffolio stores an encrypted access token on the server. You can disconnect at any time, which deletes the token."
            action={
              isGithubConfigured ? (
                <ButtonLink href="/api/github/oauth/start" size="sm">
                  Connect GitHub
                </ButtonLink>
              ) : (
                <ButtonLink href="/dashboard/settings" size="sm">
                  Open GitHub setup instructions
                </ButtonLink>
              )
            }
            secondaryAction={
              <ButtonLink href="/dashboard/projects/new" variant="secondary" size="sm">
                Create a project manually
              </ButtonLink>
            }
          />
        </div>
      );
    }

    connectionLogin = connection.login;
    try {
      const result = await listRepositories(decryptToken(connection.token_cipher));
      repos = result.repos;
      truncated = result.hasMore;
    } catch (caught) {
      error =
        caught instanceof GitHubError || caught instanceof ConfigurationError
          ? caught.message
          : "Could not load your repositories from GitHub. Try again shortly.";
    }
  }

  const needle = query?.toLowerCase();
  const filtered = needle
    ? repos.filter((repo) =>
        [repo.full_name, repo.description ?? "", repo.language ?? "", ...repo.topics]
          .join(" ")
          .toLowerCase()
          .includes(needle),
      )
    : repos;

  return (
    <div className="max-w-3xl space-y-5">
      <Alert
        tone={isDemoMode ? "warning" : "info"}
        title={
          isDemoMode
            ? "Sample GitHub data — not a live connection"
            : connectionLogin
              ? `Connected as ${connectionLogin}`
              : "Connected to GitHub"
        }
      >
        {isDemoMode
          ? "These repositories are fabricated sample data shipped with the app. Nothing is fetched from GitHub, and importing one creates a project whose repository metadata is labelled as sample data."
          : `Only repositories your token can access are listed. ${repos.length > 0 ? pluralize(repos.length, "repository", "repositories") : ""}${truncated ? " (the 100 most recently updated)" : ""}.`}
      </Alert>

      {error ? (
        <Alert
          tone="danger"
          title="GitHub could not be reached"
          action={
            <Link
              href="/dashboard/settings"
              className="text-accent inline-flex items-center gap-1 text-xs font-medium hover:underline"
            >
              <RefreshCw className="size-3" aria-hidden="true" />
              Reconnect
            </Link>
          }
        >
          {error}
        </Alert>
      ) : null}

      {repos.length === 0 && !error ? (
        <EmptyState
          icon={<GitBranch className="size-5" aria-hidden="true" />}
          title="No repositories available"
          description="The GitHub account has no repositories this token can read. Create one on GitHub, or add a project manually."
          action={
            <ButtonLink href="/dashboard/projects/new" size="sm">
              Add a project manually
            </ButtonLink>
          }
        />
      ) : null}

      {repos.length > 0 ? (
        <form
          method="get"
          action="/dashboard/projects/new"
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="tab" value="import" />
          <Field label="Search repositories" htmlFor="repo-search" className="flex-1">
            <Input
              id="repo-search"
              name="q"
              type="search"
              defaultValue={query ?? ""}
              maxLength={80}
              placeholder="Name, language or description"
            />
          </Field>
          <Button type="submit" variant="secondary">
            <Search className="size-3.5" aria-hidden="true" />
            Search
          </Button>
          {query ? (
            <ButtonLink href="/dashboard/projects/new?tab=import" variant="ghost" size="sm">
              Clear
            </ButtonLink>
          ) : null}
        </form>
      ) : null}

      {repos.length > 0 && filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="size-5" aria-hidden="true" />}
          title="No repositories match that search"
          description={`${pluralize(repos.length, "repository", "repositories")} are available to this connection. Try a shorter search, or clear it.`}
          action={
            <ButtonLink href="/dashboard/projects/new?tab=import" size="sm">
              Clear search
            </ButtonLink>
          }
        />
      ) : null}

      {filtered.length > 0 ? (
        <ActionForm
          action={importRepositoryAction}
          submitLabel="Import repository"
          pendingLabel="Importing…"
          footerNote="Imported repository facts are labelled as GitHub-sourced."
        >
          <fieldset className="space-y-3">
            <legend className="text-fg text-sm font-semibold">Choose a repository</legend>
            <div className="border-border bg-canvas max-h-[26rem] space-y-2 overflow-y-auto rounded-xl border p-2">
              {filtered.map((repo, index) => {
                const inputId = `import-repo-${index}`;
                return (
                  <div
                    key={repo.full_name}
                    className="hover:border-border hover:bg-surface-hover/60 has-[:checked]:border-border-accent has-[:checked]:bg-accent-soft/40 flex items-start gap-3 rounded-lg border border-transparent p-3 transition-colors"
                  >
                    <input
                      id={inputId}
                      type="radio"
                      name="repository"
                      value={repo.full_name}
                      defaultChecked={index === 0 && !query}
                      required
                      className="focus-visible:outline-ring mt-1 size-4 shrink-0 accent-[var(--accent-strong)] focus-visible:outline-2 focus-visible:outline-offset-2"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor={inputId}
                          className="text-fg cursor-pointer truncate font-mono text-sm font-medium"
                        >
                          {repo.full_name}
                        </label>
                        {repo.private ? (
                          <Badge variant="warning">
                            <Lock className="size-3" aria-hidden="true" />
                            Private
                          </Badge>
                        ) : null}
                        {isDemoMode ? <Badge variant="outline">Sample</Badge> : null}
                      </div>
                      <p className="text-fg-muted text-xs leading-relaxed">
                        {repo.description ?? "No description on GitHub."}
                      </p>
                      <div className="text-fg-subtle flex flex-wrap items-center gap-3 text-[11px]">
                        <span className="inline-flex items-center gap-1">
                          <Star className="size-3" aria-hidden="true" />
                          {repo.stars}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitFork className="size-3" aria-hidden="true" />
                          {repo.forks}
                        </span>
                        {repo.language ? <span>{repo.language}</span> : null}
                        <span>Updated {formatRelativeTime(repo.updated_at)}</span>
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-accent inline-flex items-center gap-1 hover:underline"
                        >
                          <ExternalLink className="size-3" aria-hidden="true" />
                          View on GitHub
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="import-category" required>
              <Select id="import-category" name="category" defaultValue="Web application">
                {PROJECT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </Field>

            <div className="flex items-end pb-2">
              <Checkbox
                id="import-public"
                name="isPublic"
                label="Publish this project immediately"
                description="You can change this later."
              />
            </div>
          </div>
        </ActionForm>
      ) : null}

      {isDemoMode ? (
        <p className="text-fg-subtle flex items-start gap-1.5 text-[11px] leading-relaxed">
          <KeyRound className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />A live connection
          needs GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET plus a 32-byte TOKEN_ENCRYPTION_KEY. See
          the README and docs/DEPLOYMENT.md.
        </p>
      ) : null}
    </div>
  );
}
