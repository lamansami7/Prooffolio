"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { errorMessage } from "@/lib/errors";
import { checkbox, str } from "@/lib/form";
import type { ProjectInput } from "@/lib/types";
import { fieldErrors } from "@/lib/validation/common";
import { projectSchema } from "@/lib/validation/schemas";
import { authed, logActivity } from "@/app/actions/helpers";

function parseProject(formData: FormData) {
  return projectSchema.safeParse({
    name: str(formData, "name"),
    shortDescription: str(formData, "shortDescription"),
    description: str(formData, "description"),
    category: str(formData, "category") || "Other",
    status: str(formData, "status") || "planning",
    repoUrl: str(formData, "repoUrl"),
    demoUrl: str(formData, "demoUrl"),
    imageUrl: str(formData, "imageUrl"),
    startDate: str(formData, "startDate"),
    completionDate: str(formData, "completionDate"),
    challenges: str(formData, "challenges"),
    solutions: str(formData, "solutions"),
    lessons: str(formData, "lessons"),
    futureImprovements: str(formData, "futureImprovements"),
    isPublic: checkbox(formData, "isPublic"),
    isFeatured: checkbox(formData, "isFeatured"),
    technologies: formData
      .getAll("technologies")
      .filter((value): value is string => typeof value === "string"),
  });
}

function toInput(data: ReturnType<typeof projectSchema.parse>): ProjectInput {
  return {
    name: data.name,
    short_description: data.shortDescription,
    description: data.description ?? "",
    category: data.category,
    status: data.status,
    repo_url: data.repoUrl,
    demo_url: data.demoUrl,
    image_url: data.imageUrl,
    start_date: data.startDate,
    completion_date: data.completionDate,
    challenges: data.challenges,
    solutions: data.solutions,
    lessons: data.lessons,
    future_improvements: data.futureImprovements,
    is_public: data.isPublic,
    is_featured: data.isFeatured,
    technologies: data.technologies,
  };
}

export async function createProjectAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = parseProject(formData);
  if (!parsed.success) {
    return errorState("Please fix the highlighted fields.", fieldErrors(parsed.error));
  }

  try {
    const project = await store.createProject(user.id, toInput(parsed.data));
    await logActivity(store, user.id, {
      type: "project_created",
      message: `Created project ${project.name}`,
      projectId: project.id,
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/projects");
    redirect(`/dashboard/projects/${project.id}?flash=created`);
  } catch (error) {
    if (isRedirect(error)) throw error;
    return errorState(errorMessage(error, "Could not create that project."));
  }
}

export async function updateProjectAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  if (!id) return errorState("That project could not be found.");

  const parsed = parseProject(formData);
  if (!parsed.success) {
    return errorState("Please fix the highlighted fields.", fieldErrors(parsed.error));
  }

  try {
    const project = await store.updateProject(user.id, id, toInput(parsed.data));
    await logActivity(store, user.id, {
      type: "project_updated",
      message: `Updated project ${project.name}`,
      projectId: project.id,
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${id}`);
    revalidatePath("/dashboard/skills");
    revalidatePath("/explore");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Project updated.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not update that project."));
  }
}

export async function toggleProjectVisibilityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  const makePublic = str(formData, "visibility") === "public";

  try {
    const project = await store.updateProject(user.id, id, { is_public: makePublic });
    await logActivity(store, user.id, {
      type: makePublic ? "project_published" : "project_unpublished",
      message: makePublic
        ? `Published ${project.name} to the public portfolio`
        : `Made ${project.name} private`,
      projectId: project.id,
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${id}`);
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    revalidatePath("/explore");
    return successState(makePublic ? "Project published." : "Project is now private.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not change the visibility."));
  }
}

export async function archiveProjectAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  const archive = str(formData, "mode") !== "restore";

  try {
    const existing = await store.getProject(user.id, id);
    if (!existing) return errorState("That project no longer exists.");

    // Archiving keeps status = 'archived' (badges, filters and the edit form all
    // rely on it) and records the previous status so restore returns the project
    // to planning / in progress / completed instead of guessing.
    const project = await store.updateProject(
      user.id,
      id,
      archive
        ? {
            status: "archived",
            archived_from_status:
              existing.status === "archived"
                ? (existing.archived_from_status ?? null)
                : existing.status,
            is_public: false,
          }
        : {
            status: existing.archived_from_status ?? "completed",
            archived_at: null,
            archived_from_status: null,
          },
    );
    await logActivity(store, user.id, {
      type: "project_archived",
      message: archive ? `Archived project ${project.name}` : `Restored project ${project.name}`,
      projectId: project.id,
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${id}`);
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState(archive ? "Project archived." : "Project restored.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not archive that project."));
  }
}

export async function deleteProjectAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");

  try {
    const project = await store.getProject(user.id, id);
    if (!project) return errorState("That project no longer exists.");
    await store.deleteProject(user.id, id);
    await logActivity(store, user.id, {
      type: "project_deleted",
      message: `Deleted project ${project.name}`,
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/projects");
    revalidatePath("/dashboard/evidence");
    revalidatePath("/dashboard/milestones");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Project deleted.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not delete that project."));
  }
}

function isRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}
