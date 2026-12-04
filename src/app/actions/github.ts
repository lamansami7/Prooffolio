"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { ConfigurationError, errorMessage, ValidationError } from "@/lib/errors";
import { isDemoMode } from "@/lib/env";
import { checkbox, str } from "@/lib/form";
import { decryptToken } from "@/lib/github/crypto";
import { fetchRepository, GitHubError } from "@/lib/github/client";
import { findMockRepository } from "@/lib/github/mock";
import { rateLimit } from "@/lib/rate-limit";
import { authed, logActivity } from "@/app/actions/helpers";
import type { GithubRepoMeta } from "@/lib/types";

export async function disconnectGithubAction(
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  try {
    await store.deleteGithubConnection(user.id);
    await logActivity(store, user.id, {
      type: "github_disconnected",
      message: "Disconnected GitHub and deleted the stored token",
    });
    revalidatePath("/dashboard/settings");
    return successState("GitHub disconnected. The stored token was deleted.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not disconnect GitHub."));
  }
}

async function repoForUser(userId: string, fullName: string): Promise<GithubRepoMeta> {
  if (isDemoMode) {
    const mock = findMockRepository(fullName);
    if (!mock) {
      throw new ValidationError("That repository is not part of the demo catalogue.");
    }
    return mock;
  }

  const { store } = { store: await (await import("@/services/store")).getDataStore() };
  const connection = await store.getGithubConnection(userId);
  if (!connection || connection.revoked_at) {
    throw new ValidationError("Connect GitHub before importing a repository.");
  }
  const token = decryptToken(connection.token_cipher);
  const repo = await fetchRepository(token, fullName);
  await store.touchGithubConnection(userId, { last_synced_at: new Date().toISOString() });
  return repo;
}

export async function importRepositoryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const limited = rateLimit(`github:import:${user.id}`, 20, 60_000);
  if (!limited.ok) {
    return errorState(`Too many imports. Try again in ${limited.retryAfterSeconds} seconds.`);
  }
  const repository = str(formData, "repository").trim();
  const category = str(formData, "category") || "Web application";
  const isPublic = checkbox(formData, "isPublic");

  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
    return errorState("Choose a repository to import.");
  }

  let projectId: string | null = null;

  try {
    const repo = await repoForUser(user.id, repository);
    const name = repo.full_name.split("/")[1] ?? repo.full_name;

    const existing = await store.listProjects(user.id, { includeArchived: true, sort: "updated" });
    if (
      existing.some(
        (project) => project.repo_full_name?.toLowerCase() === repo.full_name.toLowerCase(),
      )
    ) {
      return errorState("You have already imported that repository.");
    }

    const project = await store.createProject(user.id, {
      name,
      short_description:
        repo.description?.slice(0, 280) ?? `Imported from GitHub: ${repo.full_name}`,
      description: repo.description ?? "",
      category,
      status: "in_progress",
      repo_url: repo.html_url,
      demo_url: repo.homepage ?? null,
      is_public: isPublic,
      source: "github",
      github_meta: repo,
      technologies: repo.languages.slice(0, 6),
    });

    projectId = project.id;
    await logActivity(store, user.id, {
      type: "github_connected",
      message: isDemoMode
        ? `Imported sample repository ${repo.full_name}`
        : `Imported repository ${repo.full_name} from GitHub`,
      projectId: project.id,
      metadata: { live: !isDemoMode },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/projects");
    revalidatePath("/dashboard/skills");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
  } catch (error) {
    if (error instanceof GitHubError) return errorState(error.message);
    if (error instanceof ValidationError) return errorState(error.message);
    if (error instanceof ConfigurationError) return errorState(error.message);
    return errorState(errorMessage(error, "Could not import that repository."));
  }

  if (projectId) redirect(`/dashboard/projects/${projectId}?flash=github-connected`);
  return errorState("Could not import that repository.");
}

export async function refreshRepoMetadataAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const limited = rateLimit(`github:refresh:${user.id}`, 60, 60_000);
  if (!limited.ok) {
    return errorState(`Too many refreshes. Try again in ${limited.retryAfterSeconds} seconds.`);
  }
  const projectId = str(formData, "id");

  try {
    const project = await store.getProject(user.id, projectId);
    if (!project) return errorState("That project could not be found.");
    if (!project.repo_full_name) {
      return errorState("This project is not linked to a GitHub repository.");
    }

    const repo = await repoForUser(user.id, project.repo_full_name);
    await store.updateProject(user.id, projectId, { github_meta: repo });
    await logActivity(store, user.id, {
      type: "github_refreshed",
      message: `Refreshed metadata for ${repo.full_name}`,
      projectId,
      metadata: { live: !isDemoMode },
    });
    revalidatePath(`/dashboard/projects/${projectId}`);
    revalidatePath("/dashboard/projects");
    return successState(
      isDemoMode
        ? "Sample repository metadata refreshed."
        : "Repository metadata refreshed from GitHub.",
    );
  } catch (error) {
    if (error instanceof GitHubError) return errorState(error.message);
    return errorState(errorMessage(error, "Could not refresh that repository."));
  }
}
