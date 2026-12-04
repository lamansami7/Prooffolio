import "server-only";

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { ALLOWED_MIME_TYPES } from "@/lib/uploads";
import { getDataStore } from "@/services/store";

/**
 * Stream an evidence attachment.
 *
 * Authorization is enforced here, not in the UI:
 *   - `getEvidenceForAccess` returns the record only for its owner, or when the
 *     evidence is public AND its project is public AND the portfolio is
 *     published. Everything else is a 404 (never a 403, which would confirm the
 *     record exists).
 *   - Files are served from a private bucket; there is no public object URL.
 */
export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const user = await getSessionUser();
  const store = await getDataStore();
  const evidence = await store.getEvidenceForAccess(id, user?.id ?? null);

  if (!evidence || !evidence.file_path) {
    return new NextResponse("Not found", { status: 404 });
  }

  const file = await store.readFile(evidence.user_id, evidence.file_path);
  if (!file) {
    return new NextResponse("Not found", { status: 404 });
  }

  const declared = evidence.mime_type ?? file.mimeType;
  const mimeType = (ALLOWED_MIME_TYPES as readonly string[]).includes(declared)
    ? declared
    : "application/octet-stream";
  const inline = mimeType.startsWith("image/") || mimeType === "application/pdf";
  const filename = sanitizeFilename(evidence.file_name ?? file.name);

  const blob = new Blob([new Uint8Array(file.bytes)], { type: mimeType });

  return new NextResponse(blob, {
    status: 200,
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(blob.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'",
    },
  });
}

function sanitizeFilename(value: string): string {
  return (
    value
      .replace(/["\\\r\n]/g, "")
      .replace(/[^\w.\- ]+/g, "_")
      .slice(0, 100) || "evidence"
  );
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
