import {
  CalendarDays,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GitBranch,
  PencilLine,
  Trash2,
  UserRound,
} from "lucide-react";
import { deleteEvidenceAction, updateEvidenceAction } from "@/app/actions/evidence";
import { EvidenceTypeBadge, evidenceTypeConfig } from "@/components/evidence/evidence-type";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import type { Evidence } from "@/lib/types";
import { formatBytes, formatDate, hostFromUrl, safeExternalUrl } from "@/lib/utils";

export function EvidenceList({
  evidence,
  projectNames,
  showProject = false,
  canManage = true,
  emptyMessage = "No evidence attached yet. Screenshots, test reports and release links make the work verifiable.",
}: {
  evidence: Evidence[];
  projectNames?: Map<string, string>;
  showProject?: boolean;
  canManage?: boolean;
  emptyMessage?: string;
}) {
  if (evidence.length === 0) {
    return (
      <p className="border-border-strong bg-canvas/60 text-fg-muted rounded-lg border border-dashed px-4 py-6 text-center text-sm">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {evidence.map((item) => {
        const config = evidenceTypeConfig(item.evidence_type);
        const Icon = config.icon;
        const link = safeExternalUrl(item.url);
        const projectName = projectNames?.get(item.project_id);
        const isPublic = item.visibility === "public";

        return (
          <li
            key={item.id}
            className="border-border bg-surface shadow-card hover:border-border-strong rounded-xl border p-4 transition-colors"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <EvidenceTypeBadge type={item.evidence_type} />
                  {showProject && projectName ? (
                    <span className="text-fg-subtle truncate text-[11px]">{projectName}</span>
                  ) : null}
                </div>
                <h3 className="text-fg text-sm leading-snug font-semibold">{item.title}</h3>
                {item.description ? (
                  <p className="text-fg-muted text-xs leading-relaxed">{item.description}</p>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <Badge variant={isPublic ? "success" : "neutral"}>
                  {isPublic ? (
                    <Eye className="size-3" aria-hidden="true" />
                  ) : (
                    <EyeOff className="size-3" aria-hidden="true" />
                  )}
                  {isPublic ? "Public" : "Private"}
                </Badge>
                <Badge variant={item.origin === "github" ? "violet" : "outline"}>
                  {item.origin === "github" ? (
                    <GitBranch className="size-3" aria-hidden="true" />
                  ) : (
                    <UserRound className="size-3" aria-hidden="true" />
                  )}
                  {item.origin === "github" ? "GitHub-sourced" : "Self-submitted"}
                </Badge>
              </div>
            </div>

            <div className="text-fg-subtle mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3" aria-hidden="true" />
                {formatDate(item.occurred_on)}
              </span>

              {link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-accent inline-flex items-center gap-1 hover:underline"
                >
                  <ExternalLink className="size-3" aria-hidden="true" />
                  {hostFromUrl(link) ?? "Open link"}
                </a>
              ) : null}

              {item.file_path && item.file_name ? (
                <a
                  href={`/api/evidence/${item.id}/file`}
                  className="text-accent inline-flex items-center gap-1 hover:underline"
                  download={item.file_name}
                >
                  <Download className="size-3" aria-hidden="true" />
                  {item.file_name}
                  {item.file_size ? ` (${formatBytes(item.file_size)})` : ""}
                </a>
              ) : null}

              {!link && !item.file_path && item.evidence_type === "note" ? (
                <span className="inline-flex items-center gap-1">
                  <FileText className="size-3" aria-hidden="true" />
                  Written note
                </span>
              ) : null}

              <span className="inline-flex items-center gap-1">
                <Icon className="size-3" aria-hidden="true" />
                {config.label}
              </span>
            </div>

            {canManage ? (
              <div className="border-border mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                <details className="group w-full">
                  <summary className="border-border bg-canvas text-fg-muted hover:border-border-strong hover:text-fg inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition-colors [&::-webkit-details-marker]:hidden">
                    <PencilLine className="size-3" aria-hidden="true" />
                    Edit details
                  </summary>
                  <div className="border-border bg-canvas mt-3 rounded-lg border p-3">
                    <ActionForm
                      action={updateEvidenceAction}
                      submitLabel="Save changes"
                      submitSize="sm"
                      submitVariant="secondary"
                      pendingLabel="Saving…"
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <Field label="Title" htmlFor={`evidence-title-${item.id}`} required>
                        <Input
                          id={`evidence-title-${item.id}`}
                          name="title"
                          required
                          minLength={2}
                          maxLength={120}
                          defaultValue={item.title}
                        />
                      </Field>
                      <Field
                        label="Description"
                        htmlFor={`evidence-description-${item.id}`}
                        optional
                      >
                        <Textarea
                          id={`evidence-description-${item.id}`}
                          name="description"
                          rows={2}
                          maxLength={2000}
                          defaultValue={item.description ?? ""}
                        />
                      </Field>
                      <Field label="Visibility" htmlFor={`evidence-visibility-${item.id}`}>
                        <Select
                          id={`evidence-visibility-${item.id}`}
                          name="visibility"
                          defaultValue={item.visibility}
                        >
                          <option value="private">Private</option>
                          <option value="public">Public</option>
                        </Select>
                      </Field>
                    </ActionForm>
                  </div>
                </details>

                <ConfirmDialog
                  action={deleteEvidenceAction}
                  title={`Delete “${item.title}”?`}
                  description="The evidence record is removed. Any attached file is deleted from storage as well. This cannot be undone."
                  confirmLabel="Delete evidence"
                  triggerLabel="Delete"
                  triggerVariant="danger-ghost"
                  hiddenFields={{ id: item.id }}
                  icon={<Trash2 className="size-4" aria-hidden="true" />}
                />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
