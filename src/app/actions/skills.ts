"use server";

import { revalidatePath } from "next/cache";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { errorMessage } from "@/lib/errors";
import { checkbox, str } from "@/lib/form";
import { fieldErrors } from "@/lib/validation/common";
import { technologySchema } from "@/lib/validation/schemas";
import { authed, logActivity } from "@/app/actions/helpers";

export async function createSkillAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = technologySchema.safeParse({
    name: str(formData, "name"),
    category: str(formData, "category") || "Other",
    lastUsedOn: str(formData, "lastUsedOn"),
    isPublic: checkbox(formData, "isPublic"),
  });
  if (!parsed.success) {
    return errorState("Please check the skill details.", fieldErrors(parsed.error));
  }

  try {
    const skill = await store.createTechnology(user.id, {
      name: parsed.data.name,
      category: parsed.data.category,
      last_used_on: parsed.data.lastUsedOn,
      is_public: parsed.data.isPublic,
    });
    await logActivity(store, user.id, {
      type: "technology_added",
      message: `Added ${skill.name} to skills`,
    });
    revalidatePath("/dashboard/skills");
    revalidatePath("/dashboard");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState(`${skill.name} added.`);
  } catch (error) {
    return errorState(errorMessage(error, "Could not add that skill."));
  }
}

export async function updateSkillAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  const parsed = technologySchema.safeParse({
    name: str(formData, "name"),
    category: str(formData, "category") || "Other",
    lastUsedOn: str(formData, "lastUsedOn"),
    isPublic: checkbox(formData, "isPublic"),
  });
  if (!parsed.success) {
    return errorState("Please check the skill details.", fieldErrors(parsed.error));
  }

  try {
    await store.updateTechnology(user.id, id, {
      name: parsed.data.name,
      category: parsed.data.category,
      last_used_on: parsed.data.lastUsedOn,
      is_public: parsed.data.isPublic,
    });
    revalidatePath("/dashboard/skills");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Skill updated.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not update that skill."));
  }
}

export async function deleteSkillAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  try {
    await store.deleteTechnology(user.id, id);
    revalidatePath("/dashboard/skills");
    revalidatePath("/dashboard");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Skill removed.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not remove that skill."));
  }
}

export async function setProjectSkillsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const projectId = str(formData, "projectId");
  const names = formData
    .getAll("technologies")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);

  try {
    const project = await store.getProject(user.id, projectId);
    if (!project) return errorState("That project could not be found.");
    await store.setProjectTechnologies(user.id, projectId, names);
    revalidatePath(`/dashboard/projects/${projectId}`);
    revalidatePath("/dashboard/skills");
    revalidatePath("/dashboard");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Project technologies updated.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not update the project technologies."));
  }
}
