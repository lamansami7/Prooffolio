import "server-only";

import type { GithubRepoMeta } from "@/lib/types";

const API_BASE = "https://api.github.com";
const API_VERSION = "2022-11-28";

export class GitHubError extends Error {
  readonly status: number;
  readonly reason:
    | "unauthorized"
    | "rate_limited"
    | "not_found"
    | "forbidden"
    | "network"
    | "unknown";
  readonly retryAt: Date | null;

  constructor(
    message: string,
    reason: GitHubError["reason"],
    status = 502,
    retryAt: Date | null = null,
  ) {
    super(message);
    this.name = "GitHubError";
    this.reason = reason;
    this.status = status;
    this.retryAt = retryAt;
  }
}

interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string | null;
}

interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  archived: boolean;
  description: string | null;
  html_url: string;
  default_branch: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  topics?: string[];
  updated_at: string;
  pushed_at: string | null;
  homepage: string | null;
  license: { spdx_id: string | null; name: string } | null;
}

async function githubFetch<T>(path: string, token: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": API_VERSION,
        "User-Agent": "prooffolio-portfolio-app",
      },
      cache: "no-store",
    });
  } catch {
    throw new GitHubError("Could not reach GitHub. Check the network and try again.", "network");
  }

  if (response.ok) {
    return (await response.json()) as T;
  }

  const remaining = response.headers.get("x-ratelimit-remaining");
  const reset = response.headers.get("x-ratelimit-reset");
  const retryAt = reset ? new Date(Number(reset) * 1000) : null;

  if (response.status === 401) {
    throw new GitHubError(
      "Your GitHub authorization has expired or been revoked. Reconnect GitHub to continue.",
      "unauthorized",
      401,
    );
  }
  if (response.status === 404) {
    throw new GitHubError(
      "That repository no longer exists or your account cannot access it.",
      "not_found",
      404,
    );
  }
  if (response.status === 429 || (response.status === 403 && remaining === "0")) {
    const when = retryAt ? ` Try again after ${retryAt.toLocaleTimeString("en-US")}.` : "";
    throw new GitHubError(
      `GitHub's API rate limit was reached.${when}`,
      "rate_limited",
      429,
      retryAt,
    );
  }
  if (response.status === 403) {
    throw new GitHubError(
      "GitHub refused that request. The token may be missing a required scope.",
      "forbidden",
      403,
    );
  }

  throw new GitHubError(
    "GitHub returned an unexpected response. Try again shortly.",
    "unknown",
    502,
  );
}

export async function fetchGitHubUser(token: string): Promise<GitHubUser> {
  return githubFetch<GitHubUser>("/user", token);
}

function toRepoMeta(repo: GitHubRepo, languages: string[] = []): GithubRepoMeta {
  return {
    full_name: repo.full_name,
    description: repo.description,
    html_url: repo.html_url,
    default_branch: repo.default_branch,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    open_issues: repo.open_issues_count,
    language: repo.language,
    languages: languages.length > 0 ? languages : repo.language ? [repo.language] : [],
    topics: repo.topics ?? [],
    updated_at: repo.updated_at,
    pushed_at: repo.pushed_at,
    homepage: repo.homepage,
    private: repo.private,
    archived: repo.archived,
    license: repo.license?.spdx_id ?? repo.license?.name ?? null,
  };
}

/**
 * List repositories the token can access.
 *
 * Uses `/user/repos` with explicit affiliations so the result matches what the
 * user sees on GitHub. Pagination is bounded: three pages of 100 is plenty for
 * a portfolio picker and keeps API usage predictable.
 */
export async function listRepositories(
  token: string,
  options: { page?: number; perPage?: number } = {},
): Promise<{ repos: GithubRepoMeta[]; page: number; hasMore: boolean }> {
  const page = Math.max(1, options.page ?? 1);
  const perPage = Math.min(100, Math.max(1, options.perPage ?? 100));
  const params = new URLSearchParams({
    affiliation: "owner,collaborator,organization_member",
    sort: "updated",
    direction: "desc",
    per_page: String(perPage),
    page: String(page),
  });

  const repos = await githubFetch<GitHubRepo[]>(`/user/repos?${params.toString()}`, token);
  return {
    repos: repos.filter((repo) => !repo.archived).map((repo) => toRepoMeta(repo)),
    page,
    hasMore: repos.length === perPage,
  };
}

export async function fetchRepository(token: string, fullName: string): Promise<GithubRepoMeta> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(fullName)) {
    throw new GitHubError("Repository names look like owner/name.", "not_found", 400);
  }
  const repo = await githubFetch<GitHubRepo>(`/repos/${fullName}`, token);
  let languages: string[] = [];
  try {
    const result = await githubFetch<Record<string, number>>(`/repos/${fullName}/languages`, token);
    languages = Object.entries(result)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  } catch {
    // Languages are a nice-to-have; a failure here must not break an import.
    languages = repo.language ? [repo.language] : [];
  }
  return toRepoMeta(repo, languages);
}

export interface GitHubTokenResponse {
  access_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

/** Exchange an OAuth code for an access token. Never logged. */
export async function exchangeOAuthCode(
  clientId: string,
  clientSecret: string,
  code: string,
  redirectUri: string,
): Promise<GitHubTokenResponse> {
  let response: Response;
  try {
    response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
      cache: "no-store",
    });
  } catch {
    throw new GitHubError("Could not reach GitHub to complete the connection.", "network");
  }

  if (!response.ok) {
    throw new GitHubError("GitHub rejected the authorization code.", "unknown", 502);
  }
  return (await response.json()) as GitHubTokenResponse;
}
