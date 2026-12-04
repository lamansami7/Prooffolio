import { Download, ExternalLink, FileText, Paperclip } from "lucide-react";
import Link from "next/link";
import { evidenceTypeConfig } from "@/components/evidence/evidence-type";
import { Badge } from "@/components/ui/badge";
import type { Evidence, ProjectWithCounts } from "@/lib/types";
import { formatDate, groupBy, safeExternalUrl } from "@/lib/utils";

/**
 * Public evidence gallery.
 *
 * Only evidence the store returned for a published portfolio reaches this
 * component, so visibility is enforced server-side rather than here. Each item
 * is attributed to its project and labelled by type; the origin badge makes it
 * clear when a record describes GitHub-sourced material.
 */
export function EvidenceGallery({
  evidence,
  projects,
  username,
}: {
  evidence: Evidence[];
  projects: ProjectWithCounts[];
  username?: string;
}) {
  if (evidence.length === 0) return null;
  const grouped = groupBy(evidence, (item) => item.project_id);
  const projectById = new Map(projects.map((project) => [project.id, project]));

  return (
    <div className="space-y-8">
      {Object.entries(grouped).map(([projectId, items]) => {
        const project = projectById.get(projectId);
        return (
          <div key={projectId} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-fg text-sm font-semibold">
                {project && username ? (
                  <Link href={`/u/${username}/${project.slug}`} className="hover:text-accent">
                    {project.name}
                  </Link>
                ) : (
                  (project?.name ?? "Project")
                )}
              </h3>
              <p className="text-fg-subtle font-mono text-[11px]">
                {items.length} {items.length === 1 ? "record" : "records"}
              </p>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2">
              {items.map((item) => {
                const config = evidenceTypeConfig(item.evidence_type);
                const Icon = config.icon;
                const external = safeExternalUrl(item.url);
                const fileHref = item.file_path ? `/api/evidence/${item.id}/file` : null;

                return (
                  <li
                    key={item.id}
                    className="border-border bg-surface hover:border-border-strong flex flex-col rounded-lg border p-4 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <span className="border-border bg-canvas text-fg-muted flex size-8 shrink-0 items-center justify-center rounded-md border">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-fg-subtle text-[10px] font-medium tracking-wider uppercase">
                            {config.label}
                          </span>
                          <span aria-hidden="true" className="text-border-strong">
                            ·
                          </span>
                          <time
                            dateTime={item.occurred_on}
                            className="text-fg-subtle font-mono text-[10px]"
                          >
                            {formatDate(item.occurred_on)}
                          </time>
                          {item.origin === "github" ? (
                            <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                              GitHub-sourced
                            </Badge>
                          ) : null}
                        </div>
                        <h4 className="text-fg mt-1 text-sm leading-snug font-medium">
                          {item.title}
                        </h4>
                      </div>
                    </div>

                    {item.description ? (
                      <p className="text-fg-muted mt-2 line-clamp-4 text-xs leading-relaxed">
                        {item.description}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                      {external ? (
                        <a
                          href={external}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-accent inline-flex items-center gap-1 underline-offset-4 hover:underline"
                        >
                          <ExternalLink className="size-3" aria-hidden="true" />
                          Open link
                        </a>
                      ) : null}
                      {fileHref ? (
                        <a
                          href={fileHref}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-accent inline-flex items-center gap-1 underline-offset-4 hover:underline"
                        >
                          {item.mime_type?.startsWith("image/") ? (
                            <Paperclip className="size-3" aria-hidden="true" />
                          ) : (
                            <Download className="size-3" aria-hidden="true" />
                          )}
                          {item.file_name ?? "Attachment"}
                        </a>
                      ) : null}
                      {!external && !fileHref ? (
                        <span className="text-fg-subtle inline-flex items-center gap-1">
                          <FileText className="size-3" aria-hidden="true" />
                          Written note
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <p className="text-fg-subtle text-[11px] leading-relaxed">
        Evidence is supplied by the portfolio owner. Prooffolio records the link or attachment but
        does not independently verify third-party claims.
      </p>
    </div>
  );
}
