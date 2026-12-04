import { ValidationError } from "@/lib/errors";
import { formatBytes } from "@/lib/utils";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * Allowed evidence file types.
 *
 * SVG is deliberately excluded: user-uploaded SVG can carry script and would be
 * served from our own origin. Everything else here is either inert or rendered
 * through a download response.
 */
export const ALLOWED_MIME_TYPES = [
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
] as const;

export const ALLOWED_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "pdf",
  "txt",
  "md",
  "csv",
  "json",
  "zip",
] as const;

export function isAllowedExtension(name: string): boolean {
  const extension = name.split(".").pop()?.toLowerCase();
  return Boolean(extension && (ALLOWED_EXTENSIONS as readonly string[]).includes(extension));
}

export function validateUpload(file: File): void {
  if (file.size === 0) {
    throw new ValidationError("That file is empty. Choose a different file.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ValidationError(
      `Files must be ${formatBytes(MAX_UPLOAD_BYTES)} or smaller. That file is ${formatBytes(file.size)}.`,
    );
  }
  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new ValidationError(
      "That file type is not supported. Use an image, PDF, plain text, Markdown, CSV, JSON or ZIP.",
    );
  }
  if (!isAllowedExtension(file.name)) {
    throw new ValidationError("That file extension is not supported.");
  }
}

/** Strip directories and control characters from a display name. */
export function safeFileName(name: string): string {
  return (
    name
      .split(/[/\\]/)
      .pop()
      ?.replace(/[\u0000-\u001f\u007f]/g, "")
      .slice(0, 120) || "file"
  );
}
