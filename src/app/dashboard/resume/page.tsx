import type { Metadata } from "next";
import {
  Award,
  Briefcase,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Trash2,
  Trophy,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  createAchievementAction,
  createCertificationAction,
  createEducationAction,
  createExperienceAction,
  deleteAchievementAction,
  deleteCertificationAction,
  deleteEducationAction,
  deleteExperienceAction,
} from "@/app/actions/resume";
import { ResumeBuilder } from "@/components/resume/resume-builder";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { toResumeDraft, toResumeSource } from "@/lib/resume/data";
import { formatMonth } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Resume",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ResumePage() {
  const user = await requireUser();
  const { profile, store } = await ensureProfile(user);

  const [resume, projects, skills, education, experience, certifications, achievements] =
    await Promise.all([
      store.getResume(user.id),
      store.listProjects(user.id, { includeArchived: false, sort: "completion" }),
      store.listTechnologies(user.id),
      store.listEducation(user.id),
      store.listExperience(user.id),
      store.listCertifications(user.id),
      store.listAchievements(user.id),
    ]);

  const draft = toResumeDraft(resume);
  const source = toResumeSource({
    projects,
    skills,
    education,
    experience,
    certifications,
    achievements,
  });

  return (
    <>
      <PageHeader
        eyebrow="Career document"
        title="Resume builder"
        description="Build a clean, ATS-friendly resume from your recorded work. Everything is editable, reviewed by you, and exported as a real PDF."
        actions={
          <>
            <ButtonLink
              href={`/api/resume/pdf?template=${resume.template}`}
              external
              variant="secondary"
              size="sm"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download PDF
            </ButtonLink>
            <ButtonLink href={`/u/${profile.username}`} variant="ghost" size="sm">
              <ExternalLink className="size-3.5" aria-hidden="true" />
              Portfolio
            </ButtonLink>
          </>
        }
      />

      <Alert tone="info" title="You are the author of this document">
        Prooffolio never generates or embellishes experience, education, certifications or
        achievements. Review the preview before exporting, and only include contact details you are
        comfortable sharing.
      </Alert>

      <ResumeBuilder
        draft={draft}
        source={source}
        displayName={profile.display_name}
        username={profile.username}
      />

      <div className="space-y-5">
        <div className="border-border border-t pt-6">
          <h2 className="text-fg text-lg font-semibold tracking-tight">Supporting records</h2>
          <p className="text-fg-muted mt-1 max-w-2xl text-sm leading-relaxed">
            These records feed the resume sections. Public visibility only controls your public
            portfolio — the resume always includes what you choose to export.
          </p>
        </div>

        <RecordSection
          icon={<Briefcase className="size-4" aria-hidden="true" />}
          title="Experience"
          description="Roles you actually held. Add one line per responsibility or outcome."
          count={experience.length}
          emptyText="No experience recorded yet. Add a role, internship or freelance engagement."
          addLabel="Add experience"
          addForm={
            <ActionForm
              action={createExperienceAction}
              submitLabel="Add experience"
              pendingLabel="Adding…"
              resetOnSuccess
              submitSize="sm"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Job title" htmlFor="experience-title" required>
                  <Input id="experience-title" name="title" required maxLength={160} />
                </Field>
                <Field label="Company" htmlFor="experience-company" required>
                  <Input id="experience-company" name="company" required maxLength={160} />
                </Field>
                <Field label="Location" htmlFor="experience-location" optional>
                  <Input id="experience-location" name="location" maxLength={120} />
                </Field>
                <Field label="Start date" htmlFor="experience-start" required>
                  <Input id="experience-start" name="startDate" type="date" required />
                </Field>
                <Field
                  label="End date"
                  htmlFor="experience-end"
                  optional
                  hint="Leave blank and tick “current role” if you still work there."
                >
                  <Input id="experience-end" name="endDate" type="date" />
                </Field>
                <div className="flex items-end pb-2">
                  <Checkbox
                    id="experience-current"
                    name="isCurrent"
                    label="This is my current role"
                  />
                </div>
              </div>
              <Field
                label="What did you do?"
                htmlFor="experience-description"
                optional
                hint="One line per bullet. Keep it factual and specific."
              >
                <Textarea
                  id="experience-description"
                  name="description"
                  rows={4}
                  maxLength={4000}
                />
              </Field>
              <Checkbox
                id="experience-public"
                name="isPublic"
                label="Show on public portfolio"
                defaultChecked
              />
            </ActionForm>
          }
          list={
            <ul className="space-y-2">
              {experience.map((item) => (
                <RecordRow
                  key={item.id}
                  title={item.title}
                  subtitle={item.company}
                  meta={`${formatMonth(item.start_date)} — ${item.is_current ? "Present" : formatMonth(item.end_date)}`}
                  isPublic={item.is_public}
                  remove={
                    <ConfirmDialog
                      action={deleteExperienceAction}
                      hiddenFields={{ id: item.id }}
                      title="Remove this experience?"
                      description="It will be removed from your resume and public portfolio. This cannot be undone."
                      confirmLabel="Remove"
                      triggerLabel="Remove"
                      icon={<Trash2 className="size-3.5" aria-hidden="true" />}
                    />
                  }
                />
              ))}
            </ul>
          }
        />

        <RecordSection
          icon={<GraduationCap className="size-4" aria-hidden="true" />}
          title="Education"
          description="Qualifications you completed or are currently studying."
          count={education.length}
          emptyText="No education recorded yet. Add a degree, diploma or course."
          addLabel="Add education"
          addForm={
            <ActionForm
              action={createEducationAction}
              submitLabel="Add education"
              pendingLabel="Adding…"
              resetOnSuccess
              submitSize="sm"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Institution" htmlFor="education-institution" required>
                  <Input id="education-institution" name="institution" required maxLength={160} />
                </Field>
                <Field label="Qualification" htmlFor="education-degree" required>
                  <Input
                    id="education-degree"
                    name="degree"
                    required
                    maxLength={160}
                    placeholder="BSc (Hons)"
                  />
                </Field>
                <Field label="Field of study" htmlFor="education-field" optional>
                  <Input id="education-field" name="field" maxLength={160} />
                </Field>
                <Field label="Grade" htmlFor="education-grade" optional>
                  <Input id="education-grade" name="grade" maxLength={60} />
                </Field>
                <Field label="Start year" htmlFor="education-start" optional>
                  <Input
                    id="education-start"
                    name="startYear"
                    type="number"
                    min={1950}
                    max={2100}
                    inputMode="numeric"
                  />
                </Field>
                <Field label="End year" htmlFor="education-end" optional>
                  <Input
                    id="education-end"
                    name="endYear"
                    type="number"
                    min={1950}
                    max={2100}
                    inputMode="numeric"
                  />
                </Field>
              </div>
              <Field label="Notes" htmlFor="education-description" optional>
                <Textarea id="education-description" name="description" rows={3} maxLength={2000} />
              </Field>
              <Checkbox
                id="education-public"
                name="isPublic"
                label="Show on public portfolio"
                defaultChecked
              />
            </ActionForm>
          }
          list={
            <ul className="space-y-2">
              {education.map((item) => (
                <RecordRow
                  key={item.id}
                  title={`${item.degree}${item.field ? `, ${item.field}` : ""}`}
                  subtitle={item.institution}
                  meta={
                    item.start_year || item.end_year
                      ? `${item.start_year ?? ""} — ${item.end_year ?? "Present"}`
                      : null
                  }
                  isPublic={item.is_public}
                  remove={
                    <ConfirmDialog
                      action={deleteEducationAction}
                      hiddenFields={{ id: item.id }}
                      title="Remove this education entry?"
                      description="It will be removed from your resume and public portfolio. This cannot be undone."
                      confirmLabel="Remove"
                      triggerLabel="Remove"
                      icon={<Trash2 className="size-3.5" aria-hidden="true" />}
                    />
                  }
                />
              ))}
            </ul>
          }
        />

        <RecordSection
          icon={<Award className="size-4" aria-hidden="true" />}
          title="Certifications"
          description="Certifications you have earned, with the issuer and dates."
          count={certifications.length}
          emptyText="No certifications recorded yet."
          addLabel="Add certification"
          addForm={
            <ActionForm
              action={createCertificationAction}
              submitLabel="Add certification"
              pendingLabel="Adding…"
              resetOnSuccess
              submitSize="sm"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Certification" htmlFor="certification-name" required>
                  <Input id="certification-name" name="name" required maxLength={160} />
                </Field>
                <Field label="Issuer" htmlFor="certification-issuer" required>
                  <Input id="certification-issuer" name="issuer" required maxLength={160} />
                </Field>
                <Field label="Issued on" htmlFor="certification-issued" optional>
                  <Input id="certification-issued" name="issuedOn" type="date" />
                </Field>
                <Field label="Expires on" htmlFor="certification-expires" optional>
                  <Input id="certification-expires" name="expiresOn" type="date" />
                </Field>
                <Field label="Credential URL" htmlFor="certification-url" optional>
                  <Input
                    id="certification-url"
                    name="credentialUrl"
                    type="url"
                    placeholder="https://"
                    maxLength={2048}
                  />
                </Field>
                <Field label="Credential ID" htmlFor="certification-id" optional>
                  <Input id="certification-id" name="credentialId" maxLength={120} />
                </Field>
              </div>
              <Checkbox
                id="certification-public"
                name="isPublic"
                label="Show on public portfolio"
                defaultChecked
              />
            </ActionForm>
          }
          list={
            <ul className="space-y-2">
              {certifications.map((item) => (
                <RecordRow
                  key={item.id}
                  title={item.name}
                  subtitle={item.issuer}
                  meta={item.issued_on ? `Issued ${formatMonth(item.issued_on)}` : null}
                  isPublic={item.is_public}
                  remove={
                    <ConfirmDialog
                      action={deleteCertificationAction}
                      hiddenFields={{ id: item.id }}
                      title="Remove this certification?"
                      description="It will be removed from your resume and public portfolio. This cannot be undone."
                      confirmLabel="Remove"
                      triggerLabel="Remove"
                      icon={<Trash2 className="size-3.5" aria-hidden="true" />}
                    />
                  }
                />
              ))}
            </ul>
          }
        />

        <RecordSection
          icon={<Trophy className="size-4" aria-hidden="true" />}
          title="Achievements"
          description="Awards, competition results and other recognisable milestones."
          count={achievements.length}
          emptyText="No achievements recorded yet."
          addLabel="Add achievement"
          addForm={
            <ActionForm
              action={createAchievementAction}
              submitLabel="Add achievement"
              pendingLabel="Adding…"
              resetOnSuccess
              submitSize="sm"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title" htmlFor="achievement-title" required>
                  <Input id="achievement-title" name="title" required maxLength={160} />
                </Field>
                <Field label="Date" htmlFor="achievement-date" optional>
                  <Input id="achievement-date" name="achievedOn" type="date" />
                </Field>
              </div>
              <Field label="Description" htmlFor="achievement-description" optional>
                <Textarea
                  id="achievement-description"
                  name="description"
                  rows={3}
                  maxLength={2000}
                />
              </Field>
              <Field label="Link" htmlFor="achievement-url" optional>
                <Input
                  id="achievement-url"
                  name="url"
                  type="url"
                  placeholder="https://"
                  maxLength={2048}
                />
              </Field>
              <Checkbox
                id="achievement-public"
                name="isPublic"
                label="Show on public portfolio"
                defaultChecked
              />
            </ActionForm>
          }
          list={
            <ul className="space-y-2">
              {achievements.map((item) => (
                <RecordRow
                  key={item.id}
                  title={item.title}
                  subtitle={item.description ?? undefined}
                  meta={item.achieved_on ? formatMonth(item.achieved_on) : null}
                  isPublic={item.is_public}
                  remove={
                    <ConfirmDialog
                      action={deleteAchievementAction}
                      hiddenFields={{ id: item.id }}
                      title="Remove this achievement?"
                      description="It will be removed from your resume and public portfolio. This cannot be undone."
                      confirmLabel="Remove"
                      triggerLabel="Remove"
                      icon={<Trash2 className="size-3.5" aria-hidden="true" />}
                    />
                  }
                />
              ))}
            </ul>
          }
        />
      </div>

      <Card className="bg-canvas-elevated/40 border-dashed">
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="border-border bg-surface text-fg-muted flex size-9 shrink-0 items-center justify-center rounded-lg border">
              <FileText className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-fg text-sm font-medium">How the export works</p>
              <p className="text-fg-muted mt-0.5 max-w-2xl text-xs leading-relaxed">
                The PDF is generated on the server from the resume you saved, using the selected
                template. It contains real selectable text with a single-column layout, so applicant
                tracking systems can read it. No images, icons or decorative graphics are included.
              </p>
            </div>
          </div>
          <ButtonLink
            href={`/api/resume/pdf?template=${resume.template}`}
            external
            variant="secondary"
            size="sm"
            className="shrink-0"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Export saved resume
          </ButtonLink>
        </div>
      </Card>
    </>
  );
}

function RecordSection({
  icon,
  title,
  description,
  count,
  emptyText,
  addLabel,
  addForm,
  list,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  count: number;
  emptyText: string;
  addLabel: string;
  addForm: ReactNode;
  list: ReactNode;
}) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-4">
        <div className="flex items-start gap-3">
          <span className="border-border bg-canvas text-fg-muted flex size-8 shrink-0 items-center justify-center rounded-lg border">
            {icon}
          </span>
          <div className="space-y-1">
            <h2 className="text-fg text-base font-semibold">{title}</h2>
            <p className="text-fg-muted max-w-xl text-sm">{description}</p>
          </div>
        </div>
        <Badge variant="neutral">
          {count} {count === 1 ? "entry" : "entries"}
        </Badge>
      </div>

      <div className="border-border space-y-3 border-t p-5">
        {count === 0 ? <p className="text-fg-muted text-sm">{emptyText}</p> : list}

        <details className="group border-border bg-canvas rounded-lg border p-3">
          <summary className="text-accent cursor-pointer list-none text-sm font-medium marker:hidden">
            + {addLabel}
          </summary>
          <div className="border-border mt-4 border-t pt-4">{addForm}</div>
        </details>
      </div>
    </Card>
  );
}

function RecordRow({
  title,
  subtitle,
  meta,
  isPublic,
  remove,
}: {
  title: string;
  subtitle?: string;
  meta?: string | null;
  isPublic: boolean;
  remove: ReactNode;
}) {
  return (
    <li className="border-border bg-canvas flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-fg text-sm font-medium">{title}</p>
          <Badge variant={isPublic ? "success" : "outline"}>
            {isPublic ? "Public" : "Private"}
          </Badge>
        </div>
        {subtitle ? <p className="text-fg-muted mt-0.5 text-xs">{subtitle}</p> : null}
        {meta ? <p className="text-fg-subtle mt-0.5 font-mono text-[11px]">{meta}</p> : null}
      </div>
      <div className="shrink-0">{remove}</div>
    </li>
  );
}
