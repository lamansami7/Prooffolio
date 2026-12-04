"use client";

import { Download, Eye, FileText, Loader2, Save } from "lucide-react";
import { useActionState, useEffect, useMemo, useState } from "react";
import { updateResumeAction } from "@/app/actions/resume";
import { ResumePreview } from "@/components/resume/resume-preview";
import { SectionOrder } from "@/components/resume/section-order";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { flattenFieldErrors, idleState } from "@/lib/action-state";
import {
  buildResumeDocument,
  RESUME_SECTION_LABELS,
  type ResumeDraft,
  type ResumeSourceData,
} from "@/lib/resume/types";
import type { ResumeContact, ResumeSection, ResumeTemplate } from "@/lib/types";
import { cn } from "@/lib/utils";

const TEMPLATES: { value: ResumeTemplate; label: string; description: string }[] = [
  { value: "classic", label: "Classic", description: "Centred header, serif body." },
  { value: "modern", label: "Modern", description: "Left aligned, accent headings." },
  { value: "compact", label: "Compact", description: "Tighter spacing for dense content." },
];

/**
 * Resume editor.
 *
 * The form is uncontrolled for submission (a normal server action) while the
 * same values are mirrored in state, so the preview updates as the user types.
 * Contact details are entirely user-provided — nothing is inferred.
 */
export function ResumeBuilder({
  draft,
  source,
  displayName,
  username,
}: {
  draft: ResumeDraft;
  source: ResumeSourceData;
  displayName: string;
  username: string;
}) {
  const [state, formAction, pending] = useActionState(updateResumeAction, idleState);
  const [form, setForm] = useState<ResumeDraft>(draft);
  const { toast } = useToast();

  useEffect(() => {
    if (state.status === "success" && state.message) {
      toast({ title: state.message, tone: "success" });
    }
    if (state.status === "error" && state.message) {
      toast({ title: state.message, tone: "error" });
    }
    // Reacts to the action result only, not to every keystroke.
  }, [state, toast]);

  const document = useMemo(
    () => buildResumeDocument(form, source, { displayName, username }),
    [form, source, displayName, username],
  );

  // The saved draft is re-provided by the server after a successful save, so a
  // mismatch simply means there are unsaved edits.
  const dirty = JSON.stringify(form) !== JSON.stringify(draft);
  const fieldErrors = flattenFieldErrors(state.fieldErrors);

  function setContact(key: keyof ResumeContact, value: string) {
    setForm((current) => ({ ...current, contact: { ...current.contact, [key]: value } }));
  }

  function setOrder(sectionOrder: ResumeSection[]) {
    setForm((current) => ({ ...current, sectionOrder }));
  }

  function toggleProject(id: string, checked: boolean) {
    setForm((current) => ({
      ...current,
      includedProjectIds: checked
        ? [...current.includedProjectIds, id]
        : current.includedProjectIds.filter((value) => value !== id),
    }));
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <form action={formAction} className="space-y-5">
        {state.status === "error" && state.message ? (
          <Alert tone="danger" title={state.message}>
            {fieldErrors.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4">
                {fieldErrors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            ) : null}
          </Alert>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Resume details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Resume name" htmlFor="resume-title" required>
                <Input
                  id="resume-title"
                  name="title"
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                />
              </Field>
              <Field
                label="Template"
                htmlFor="resume-template"
                hint={TEMPLATES.find((item) => item.value === form.template)?.description}
              >
                <Select
                  id="resume-template"
                  name="template"
                  value={form.template}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      template: event.target.value as ResumeTemplate,
                    }))
                  }
                >
                  {TEMPLATES.map((template) => (
                    <option key={template.value} value={template.value}>
                      {template.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact details</CardTitle>
            <p className="text-fg-muted text-xs">
              Only fill in what you want on the exported file. Nothing here is collected
              automatically.
            </p>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="resume-full-name" optional>
              <Input
                id="resume-full-name"
                name="fullName"
                autoComplete="name"
                maxLength={120}
                value={form.contact.full_name}
                onChange={(event) => setContact("full_name", event.target.value)}
              />
            </Field>
            <Field label="Email" htmlFor="resume-email" optional>
              <Input
                id="resume-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={form.contact.email}
                onChange={(event) => setContact("email", event.target.value)}
              />
            </Field>
            <Field label="Phone" htmlFor="resume-phone" optional>
              <Input
                id="resume-phone"
                name="phone"
                autoComplete="tel"
                maxLength={40}
                value={form.contact.phone}
                onChange={(event) => setContact("phone", event.target.value)}
              />
            </Field>
            <Field label="Location" htmlFor="resume-location" optional>
              <Input
                id="resume-location"
                name="location"
                autoComplete="address-level2"
                maxLength={120}
                value={form.contact.location}
                onChange={(event) => setContact("location", event.target.value)}
              />
            </Field>
            <Field label="Website" htmlFor="resume-website" optional>
              <Input
                id="resume-website"
                name="website"
                type="url"
                placeholder="https://"
                maxLength={2048}
                value={form.contact.website}
                onChange={(event) => setContact("website", event.target.value)}
              />
            </Field>
            <Field label="GitHub" htmlFor="resume-github" optional>
              <Input
                id="resume-github"
                name="github"
                type="url"
                placeholder="https://github.com/…"
                maxLength={2048}
                value={form.contact.github}
                onChange={(event) => setContact("github", event.target.value)}
              />
            </Field>
            <Field label="LinkedIn" htmlFor="resume-linkedin" optional>
              <Input
                id="resume-linkedin"
                name="linkedin"
                type="url"
                placeholder="https://linkedin.com/in/…"
                maxLength={2048}
                value={form.contact.linkedin}
                onChange={(event) => setContact("linkedin", event.target.value)}
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Professional summary</CardTitle>
            <p className="text-fg-muted text-xs">
              Write your own summary. Prooffolio does not generate or embellish it.
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <Field label="Summary" htmlFor="resume-summary" optional>
              <Textarea
                id="resume-summary"
                name="summary"
                rows={5}
                maxLength={3000}
                placeholder="One short paragraph about the work you do and the kind of role you want."
                value={form.summary}
                onChange={(event) =>
                  setForm((current) => ({ ...current, summary: event.target.value }))
                }
              />
            </Field>
            <p className="text-fg-subtle mt-1 text-right text-[11px]">{form.summary.length}/3000</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Section order</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <SectionOrder value={form.sectionOrder} onChange={setOrder} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Projects to include</CardTitle>
            <p className="text-fg-muted text-xs">
              Only the projects you tick appear on the resume. They are listed in the order you
              select them.
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {source.projects.length === 0 ? (
              <p className="text-fg-muted text-sm">
                No projects yet. Add one from the projects page to include it here.
              </p>
            ) : (
              source.projects.map((project) => (
                <Checkbox
                  key={project.id}
                  id={`resume-project-${project.id}`}
                  name="includedProjectIds"
                  value={project.id}
                  checked={form.includedProjectIds.includes(project.id)}
                  onChange={(event) => toggleProject(project.id, event.target.checked)}
                  label={project.name}
                  description={project.short_description}
                />
              ))
            )}
            {form.sectionOrder.includes("projects") && form.includedProjectIds.length === 0 ? (
              <p className="border-warning/30 bg-warning-soft text-warning rounded-md border px-2.5 py-1.5 text-[11px]">
                The projects section will be omitted from the export until you select at least one
                project.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="bg-accent-strong hover:bg-accent-strong/90 inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium text-white transition-colors disabled:pointer-events-none disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {pending ? "Saving…" : "Save resume"}
          </button>

          <ButtonLink
            href={`/api/resume/pdf?template=${form.template}`}
            external
            variant="secondary"
            size="md"
          >
            <Download className="size-4" aria-hidden="true" />
            Download PDF
          </ButtonLink>

          <span
            className={cn("text-xs", dirty ? "text-warning font-medium" : "text-fg-subtle")}
            role="status"
          >
            {pending ? "Saving your changes…" : dirty ? "Unsaved changes" : "All changes saved"}
          </span>
        </div>

        <p className="text-fg-subtle text-xs leading-relaxed">
          Review the preview and the generated PDF before you send it anywhere. The export contains
          only the fields you filled in above.
        </p>
      </form>

      <div className="xl:sticky xl:top-20 xl:self-start">
        <div className="print-hide mb-2 flex items-center justify-between gap-2">
          <h2 className="text-fg flex items-center gap-1.5 text-sm font-semibold">
            <Eye className="text-fg-subtle size-3.5" aria-hidden="true" />
            Live preview
          </h2>
          <span className="border-border bg-surface text-fg-subtle inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] tracking-wider uppercase">
            <FileText className="size-3" aria-hidden="true" />
            A4 · {form.template}
          </span>
        </div>

        <div className="border-border bg-canvas-elevated shadow-card max-h-[calc(100dvh-9rem)] overflow-y-auto rounded-xl border p-3 print:max-h-none print:overflow-visible print:border-0 print:bg-transparent print:p-0 print:shadow-none">
          <ResumePreview document={document} showPlaceholders />
        </div>

        <p className="text-fg-subtle print-hide mt-2 text-[11px] leading-relaxed">
          The preview mirrors the exported PDF. Sections without content are omitted from the file,
          and {RESUME_SECTION_LABELS.summary.toLowerCase()} appears only if you write one.
        </p>
      </div>
    </div>
  );
}
