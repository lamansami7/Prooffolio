"use server";

import { revalidatePath } from "next/cache";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { errorMessage, ValidationError } from "@/lib/errors";
import { checkbox, str } from "@/lib/form";
import { safeFileName, validateUpload } from "@/lib/uploads";
import { fieldErrors } from "@/lib/validation/common";
import { evidenceSchema, evidenceUpdateSchema } from "@/lib/validation/schemas";
import { authed, logActivity } from "@/app/actions/helpers";

const NOTE_TYPES = new Set([
  "note",
  "documentation",
  "test_report",
  "screenshot",
  "release",
  "demo",
  "deployment",
]);

export async function createEvidenceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();

  const parsed = evidenceSchema.safeParse({
    projectId: str(formData, "projectId"),
    title: str(formData, "title"),
    description: str(formData, "description"),
    evidenceType: str(formData, "evidenceType"),
    url: str(formData, "url"),
    visibility: str(formData, "visibility") || "private",
    occurredOn: str(formData, "occurredOn"),
  });

  if (!parsed.success) {
    return errorState("Please fix the highlighted fields.", fieldErrors(parsed.error));
  }

  const fileEntry = formData.get("file");
  const file = fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null;
  const data = parsed.data;

  if (!NOTE_TYPES.has(data.evidenceType)) {
    return errorState("Choose a supported evidence type.");
  }
  if (!data.url && !file && data.evidenceType !== "note") {
    return errorState("Add a link, attach a file, or choose the note type.", {
      url: ["Add a link or attach a file for this evidence type."],
    });
  }

  let uploadedPath: string | null = null;
  try {
    const project = await store.getProject(user.id, data.projectId);
    if (!project) return errorState("That project could not be found.");

    if (file) {
      validateUpload(file);
      const bytes = new Uint8Array(await file.arrayBuffer());
      uploadedPath = await store.saveFile(user.id, {
        name: safeFileName(file.name),
        mimeType: file.type,
        bytes,
      });
    }

    const evidence = await store.createEvidence(user.id, {
      project_id: data.projectId,
      title: data.title,
      description: data.description,
      evidence_type: data.evidenceType,
      url: data.url,
      file_path: uploadedPath,
      file_name: file ? safeFileName(file.name) : null,
      file_size: file ? file.size : null,
      mime_type: file ? file.type : null,
      visibility: data.visibility,
      occurred_on: data.occurredOn ?? undefined,
    });

    await logActivity(store, user.id, {
      type: "evidence_added",
      message: `Added evidence “${evidence.title}” to ${project.name}`,
      projectId: project.id,
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/evidence");
    revalidatePath(`/dashboard/projects/${project.id}`);
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);

    return successState("Evidence saved.");
  } catch (error) {
    if (uploadedPath) {
      await store.deleteFile(user.id, uploadedPath).catch(() => undefined);
    }
    if (error instanceof ValidationError) {
      return errorState(error.message, error.fieldErrors);
    }
    return errorState(errorMessage(error, "Could not save that evidence."));
  }
}

export async function updateEvidenceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  const parsed = evidenceUpdateSchema.safeParse({
    title: str(formData, "title"),
    description: str(formData, "description"),
    visibility: str(formData, "visibility") || "private",
  });
  if (!parsed.success) {
    return errorState("Please fix the highlighted fields.", fieldErrors(parsed.error));
  }

  try {
    const evidence = await store.updateEvidence(user.id, id, {
      title: parsed.data.title,
      description: parsed.data.description,
      visibility: parsed.data.visibility,
    });
    revalidatePath("/dashboard/evidence");
    revalidatePath(`/dashboard/projects/${evidence.project_id}`);
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Evidence updated.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not update that evidence."));
  }
}

export async function deleteEvidenceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");

  try {
    const evidence = await store.getEvidence(user.id, id);
    if (!evidence) return errorState("That evidence no longer exists.");
    await store.deleteEvidence(user.id, id);
    await logActivity(store, user.id, {
      type: "evidence_removed",
      message: `Removed evidence “${evidence.title}”`,
      projectId: evidence.project_id,
    });
    revalidatePath("/dashboard/evidence");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/projects/${evidence.project_id}`);
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState("Evidence deleted.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not delete that evidence."));
  }
}

export async function toggleEvidenceVisibilityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const id = str(formData, "id");
  const makePublic = checkbox(formData, "public");

  try {
    const evidence = await store.updateEvidence(user.id, id, {
      visibility: makePublic ? "public" : "private",
    });
    revalidatePath("/dashboard/evidence");
    revalidatePath(`/dashboard/projects/${evidence.project_id}`);
    const profile = await store.getProfile(user.id);
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState(
      makePublic
        ? "Evidence is public. It will appear on your portfolio only while the project and portfolio are also public."
        : "Evidence is private.",
    );
  } catch (error) {
    return errorState(errorMessage(error, "Could not change the evidence visibility."));
  }
}
