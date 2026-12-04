import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { getSessionUser } from "@/lib/auth/session";
import type { ResumeTemplate } from "@/lib/types";
import { loadResumeDocument } from "@/lib/resume/data";
import { ResumePdfDocument } from "@/lib/resume/pdf";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TEMPLATES: ResumeTemplate[] = ["classic", "modern", "compact"];

function parseTemplate(value: string | null): ResumeTemplate | undefined {
  return value && TEMPLATES.includes(value as ResumeTemplate)
    ? (value as ResumeTemplate)
    : undefined;
}

/**
 * Export the signed-in user's resume as a PDF.
 *
 * Authorization is checked here, on the server, before any data is read. The
 * response is never cached and is delivered as an attachment.
 */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json(
      { error: "You need to sign in to export a resume." },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const template = parseTemplate(new URL(request.url).searchParams.get("template"));

  try {
    const document = await loadResumeDocument(user.id, template);
    // `createElement` rather than JSX so this route handler stays a .ts file.
    const element = createElement(ResumePdfDocument, {
      document,
    }) as Parameters<typeof renderToBuffer>[0];
    const pdf = await renderToBuffer(element);
    const bytes = new Uint8Array(pdf);

    const username = document.username || user.email.split("@")[0] || "resume";
    const filename = `${slugify(username) || "resume"}-resume.pdf`;

    return new Response(bytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${filename}"`,
        "content-length": String(bytes.byteLength),
        "cache-control": "no-store, max-age=0",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    // Log only the error class: messages can contain user content.
    console.error("Resume PDF generation failed", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return Response.json(
      { error: "Could not generate the PDF. Try again, or export after saving the resume." },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }
}
