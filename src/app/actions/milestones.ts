"use server";

import { revalidatePath } from "next/cache";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { errorMessage } from "@/lib/errors";
import { str } from "@/lib/form";
import { fieldErrors } from "@/lib/validation/common";
import { milestoneSchema, milestoneStatusSchema } from "@/lib/validation/schemas";
import { authed, logActivity } from "@/app/actions/helpers";

export async function createMilestoneAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = milestoneSchema.safeParse({
    projectId: str(formData, "projectId"),
    title: str(formData, "title"),
    description: str(formData, "description"),
    status: str(formData, "status") || "pending",
    dueOn: str(formData, "dueOn"),
    evidenceId: str(formData, "evidenceId"),
  });
  if (!parsed.success) {
    return errorState("Please check the milestone details.", fieldErrors(parsed.error));
  }

  try {
    const project = await store.getProject(user.id, parsed.data.projectId);
    if (!project) return errorState("That project could not be found.");

    // Evidence is attached by id, so the server must confirm it belongs to the
    // same project rather than trusting the form's option list.
    const evidenceId = parsed.data.evidenceId || null;
    if (evidenceId) {
      const record = await store.getEvidence(user.id, evidenceId);
      if (!record || record.project_id !== parsed.data.projectId) {
        return errorState("Choose evidence that belongs to this project.");
      }
    }

    const milestone = await store.createMilestone(user.id, {
      project_id: parsed.data.projectId,
      title: parsed.data.title,
      description: parsed.data.description,
      status: parsed.data.status,
      due_on: parsed.data.dueOn,
      evidence_id: evidenceId,
    });
    await logActivity(store, user.id, {
      type: "milestone_created",
      message: `Added milestone “${milestone.title}” to ${project.name}`,
      projectId: project.id,
    });
    revalidatePath("/dashboard/milestones");
    revalidatePath(`/dashboard/projects/${project.id}`);
    revalidatePath("/dashboard");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Milestone added.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not add that milestone."));
  }
}

export async function updateMilestoneStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  const parsed = milestoneStatusSchema.safeParse({ status: str(formData, "status") });
  if (!parsed.success) return errorState("Choose a valid milestone status.");

  try {
    const milestone = await store.updateMilestone(user.id, id, { status: parsed.data.status });
    if (parsed.data.status === "completed") {
      const project = await store.getProject(user.id, milestone.project_id);
      await logActivity(store, user.id, {
        type: "milestone_completed",
        message: `Completed milestone “${milestone.title}”${project ? ` in ${project.name}` : ""}`,
        projectId: milestone.project_id,
      });
    }
    revalidatePath("/dashboard/milestones");
    revalidatePath(`/dashboard/projects/${milestone.project_id}`);
    revalidatePath("/dashboard");
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState(
      parsed.data.status === "completed" ? "Milestone completed." : "Milestone updated.",
    );
  } catch (error) {
    return errorState(errorMessage(error, "Could not update that milestone."));
  }
}

export async function deleteMilestoneAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  try {
    const milestone = await store
      .listMilestones(user.id)
      .then((rows) => rows.find((row) => row.id === id));
    await store.deleteMilestone(user.id, id);
    revalidatePath("/dashboard/milestones");
    if (milestone) revalidatePath(`/dashboard/projects/${milestone.project_id}`);
    return successState("Milestone deleted.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not delete that milestone."));
  }
}
