import { Link2, Upload } from "lucide-react";
import Link from "next/link";
import { createEvidenceAction } from "@/app/actions/evidence";
import { EVIDENCE_TYPES } from "@/components/evidence/evidence-type";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { MAX_UPLOAD_BYTES, ALLOWED_EXTENSIONS } from "@/lib/uploads";
import { formatBytes, todayISO } from "@/lib/utils";

/**
 * Add an evidence record.
 *
 * React server actions serialise the submitted form (including file inputs) into
 * multipart FormData automatically, so no explicit enctype is required.
 */
export function EvidenceForm({
  projects,
  defaultProjectId,
  idPrefix = "evidence",
}: {
  projects: { id: string; name: string }[];
  defaultProjectId?: string;
  idPrefix?: string;
}) {
  if (projects.length === 0) {
    return (
      <Alert tone="info" title="Add a project first">
        Evidence is always attached to a project.{" "}
        <Link
          href="/dashboard/projects/new"
          className="text-accent underline-offset-4 hover:underline"
        >
          Create a project
        </Link>{" "}
        and then come back to attach screenshots, test reports or notes.
      </Alert>
    );
  }

  const selected = defaultProjectId ?? projects[0]?.id;

  return (
    <ActionForm
      action={createEvidenceAction}
      submitLabel="Save evidence"
      pendingLabel="Uploading…"
      resetOnSuccess
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project" htmlFor={`${idPrefix}-project`} required>
          <Select id={`${idPrefix}-project`} name="projectId" defaultValue={selected} required>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Evidence type" htmlFor={`${idPrefix}-type`} required>
          <Select id={`${idPrefix}-type`} name="evidenceType" defaultValue="documentation">
            {EVIDENCE_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label} — {type.description}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Title"
        htmlFor={`${idPrefix}-title`}
        required
        hint="Be specific: “Test report — 78 unit tests” beats “tests”."
      >
        <Input
          id={`${idPrefix}-title`}
          name="title"
          required
          minLength={2}
          maxLength={120}
          placeholder="Test report — 78 unit / 12 integration tests"
        />
      </Field>

      <Field label="Description" htmlFor={`${idPrefix}-description`} optional>
        <Textarea
          id={`${idPrefix}-description`}
          name="description"
          rows={2}
          maxLength={2000}
          placeholder="What does this evidence show, and how was it produced?"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Link"
          htmlFor={`${idPrefix}-url`}
          optional
          hint="A commit, release, CI run, deployed demo or document URL."
        >
          <Input
            id={`${idPrefix}-url`}
            name="url"
            type="url"
            inputMode="url"
            placeholder="https://github.com/you/project/actions/runs/…"
          />
        </Field>

        <Field
          label="Occurred on"
          htmlFor={`${idPrefix}-date`}
          optional
          hint="Defaults to today if left blank."
        >
          <Input id={`${idPrefix}-date`} name="occurredOn" type="date" defaultValue={todayISO()} />
        </Field>
      </div>

      <Field
        label="Attach a file"
        htmlFor={`${idPrefix}-file`}
        optional
        hint={`Images, PDF, plain text, Markdown, CSV, JSON or ZIP. Up to ${formatBytes(MAX_UPLOAD_BYTES)}.`}
      >
        <input
          id={`${idPrefix}-file`}
          name="file"
          type="file"
          accept={[
            ...ALLOWED_EXTENSIONS.map((extension) => `.${extension}`),
            "image/png",
            "image/jpeg",
            "image/webp",
            "image/gif",
            "application/pdf",
            "text/plain",
            "text/markdown",
            "text/csv",
            "application/json",
            "application/zip",
          ].join(",")}
          className="border-border bg-canvas-elevated text-fg-muted shadow-subtle file:bg-surface-hover file:text-fg hover:border-border-strong focus-visible:outline-ring block w-full cursor-pointer rounded-lg border text-sm file:mr-3 file:cursor-pointer file:rounded-l-lg file:border-0 file:px-3 file:py-2.5 file:text-xs file:font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Visibility"
          htmlFor={`${idPrefix}-visibility`}
          hint="Private evidence is never shown on your public portfolio."
        >
          <Select id={`${idPrefix}-visibility`} name="visibility" defaultValue="private">
            <option value="private">Private — only you</option>
            <option value="public">
              Public — shown on your portfolio when the project is public
            </option>
          </Select>
        </Field>

        <div className="flex items-end pb-2">
          <p className="text-fg-subtle flex items-start gap-1.5 text-[11px] leading-relaxed">
            <Upload className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Uploaded files are stored privately and served through an access-checked route.
          </p>
        </div>
      </div>

      <p className="border-border bg-canvas text-fg-subtle flex items-start gap-1.5 rounded-lg border px-3 py-2 text-[11px] leading-relaxed">
        <Link2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Add a link or a file for every type except “Note”. Evidence is labelled as self-submitted;
        links are not independently verified.
      </p>
    </ActionForm>
  );
}
