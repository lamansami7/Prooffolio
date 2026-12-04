import "server-only";

import type { GithubRepoMeta } from "@/lib/types";

/**
 * Sample GitHub repositories for demo mode.
 *
 * These are NOT fetched from GitHub and must never be presented as a live
 * connection. The UI badges them as "sample" whenever the app runs without
 * GitHub credentials, and docs/DEPLOYMENT.md explains how to enable the real
 * integration.
 */

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

export const MOCK_GITHUB_LOGIN = "demo-developer";

export const MOCK_REPOSITORIES: GithubRepoMeta[] = [
  {
    full_name: "demo-developer/pocket-ci",
    description:
      "A tiny CI runner that executes a pipeline file locally with clear failure output.",
    html_url: "https://github.com/demo-developer/pocket-ci",
    default_branch: "main",
    stars: 128,
    forks: 14,
    open_issues: 3,
    language: "TypeScript",
    languages: ["TypeScript", "Shell", "JavaScript"],
    topics: ["ci", "developer-tools", "cli"],
    updated_at: daysAgo(2),
    pushed_at: daysAgo(2),
    homepage: null,
    private: false,
    archived: false,
    license: "MIT",
  },
  {
    full_name: "demo-developer/notes-api",
    description: "A small REST API with Postgres, request validation and contract tests.",
    html_url: "https://github.com/demo-developer/notes-api",
    default_branch: "main",
    stars: 46,
    forks: 6,
    open_issues: 1,
    language: "TypeScript",
    languages: ["TypeScript", "SQL"],
    topics: ["api", "postgres", "zod"],
    updated_at: daysAgo(9),
    pushed_at: daysAgo(8),
    homepage: "https://notes-api.example.com",
    private: false,
    archived: false,
    license: "MIT",
  },
  {
    full_name: "demo-developer/csv-lens",
    description: "Inspect large CSV files in the browser without uploading them anywhere.",
    html_url: "https://github.com/demo-developer/csv-lens",
    default_branch: "main",
    stars: 312,
    forks: 27,
    open_issues: 7,
    language: "TypeScript",
    languages: ["TypeScript", "CSS"],
    topics: ["csv", "browser", "privacy"],
    updated_at: daysAgo(21),
    pushed_at: daysAgo(20),
    homepage: "https://csv-lens.example.com",
    private: false,
    archived: false,
    license: "Apache-2.0",
  },
  {
    full_name: "demo-developer/queue-lab",
    description: "Experiments with Postgres-backed job queues: retries, locking and dead letters.",
    html_url: "https://github.com/demo-developer/queue-lab",
    default_branch: "trunk",
    stars: 31,
    forks: 2,
    open_issues: 0,
    language: "Python",
    languages: ["Python", "SQL", "Dockerfile"],
    topics: ["postgres", "queue", "experiments"],
    updated_at: daysAgo(45),
    pushed_at: daysAgo(44),
    homepage: null,
    private: false,
    archived: false,
    license: "MIT",
  },
  {
    full_name: "demo-developer/private-scratchpad",
    description:
      "Private notes and experiments. Visible only because the sample token claims access.",
    html_url: "https://github.com/demo-developer/private-scratchpad",
    default_branch: "main",
    stars: 0,
    forks: 0,
    open_issues: 0,
    language: "JavaScript",
    languages: ["JavaScript"],
    topics: [],
    updated_at: daysAgo(4),
    pushed_at: daysAgo(4),
    homepage: null,
    private: true,
    archived: false,
    license: null,
  },
  {
    full_name: "demo-developer/design-tokens-starter",
    description: "A fork-friendly starter for semantic design tokens with dark and light themes.",
    html_url: "https://github.com/demo-developer/design-tokens-starter",
    default_branch: "main",
    stars: 89,
    forks: 19,
    open_issues: 2,
    language: "CSS",
    languages: ["CSS", "TypeScript"],
    topics: ["design-system", "css", "tokens"],
    updated_at: daysAgo(64),
    pushed_at: daysAgo(63),
    homepage: null,
    private: false,
    archived: false,
    license: "MIT",
  },
];

export function findMockRepository(fullName: string): GithubRepoMeta | null {
  return (
    MOCK_REPOSITORIES.find((repo) => repo.full_name.toLowerCase() === fullName.toLowerCase()) ??
    null
  );
}
