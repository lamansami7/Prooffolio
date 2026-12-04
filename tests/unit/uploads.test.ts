import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { MAX_UPLOAD_BYTES, isAllowedExtension, safeFileName, validateUpload } from "@/lib/uploads";

function fileOf(type: string, size = 16, name = "proof.png"): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("validateUpload", () => {
  it("accepts an allowed image", () => {
    expect(() => validateUpload(fileOf("image/png"))).not.toThrow();
  });

  it("accepts a PDF and a markdown note", () => {
    expect(() => validateUpload(fileOf("application/pdf", 32, "report.pdf"))).not.toThrow();
    expect(() => validateUpload(fileOf("text/markdown", 32, "notes.md"))).not.toThrow();
  });

  it("rejects SVG because it can carry script", () => {
    expect(() => validateUpload(fileOf("image/svg+xml", 16, "x.svg"))).toThrow(ValidationError);
  });

  it("rejects files over the size limit", () => {
    expect(() => validateUpload(fileOf("image/png", MAX_UPLOAD_BYTES + 1))).toThrow(
      /10 MB|10.0 MB|smaller/,
    );
  });

  it("rejects empty files", () => {
    expect(() => validateUpload(fileOf("image/png", 0))).toThrow(ValidationError);
  });

  it("rejects an allowed MIME type with a mismatched extension", () => {
    expect(() => validateUpload(fileOf("image/png", 16, "payload.exe"))).toThrow(ValidationError);
  });
});

describe("safeFileName", () => {
  it("strips directory traversal and control characters", () => {
    expect(safeFileName("../../etc/passwd")).toBe("passwd");
    expect(safeFileName("C:\\Users\\evil\\note.txt")).toBe("note.txt");
    expect(safeFileName("bad\u0000name.png")).toBe("badname.png");
  });

  it("falls back for empty names", () => {
    expect(safeFileName("")).toBe("file");
  });
});

describe("isAllowedExtension", () => {
  it("is case-insensitive", () => {
    expect(isAllowedExtension("SCREENSHOT.PNG")).toBe(true);
    expect(isAllowedExtension("script.js")).toBe(false);
  });
});
