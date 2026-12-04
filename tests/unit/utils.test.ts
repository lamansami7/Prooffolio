import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatDate,
  formatDateRange,
  githubRepoPath,
  initials,
  percentage,
  safeExternalUrl,
  slugify,
  truncate,
  unique,
} from "@/lib/utils";

describe("safeExternalUrl", () => {
  it("accepts http and https URLs", () => {
    expect(safeExternalUrl("https://example.com/path")).toBe("https://example.com/path");
    expect(safeExternalUrl("http://example.com")).toBe("http://example.com/");
  });

  it("rejects script and data payloads", () => {
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("JaVaScRiPt:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeExternalUrl("vbscript:msgbox(1)")).toBeNull();
  });

  it("rejects relative, protocol-relative and malformed values", () => {
    expect(safeExternalUrl("//evil.example.com")).toBeNull();
    expect(safeExternalUrl("/dashboard")).toBeNull();
    expect(safeExternalUrl("not a url")).toBeNull();
    expect(safeExternalUrl("https://localhost")).toBeNull();
    expect(safeExternalUrl("")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });

  it("trims surrounding whitespace", () => {
    expect(safeExternalUrl("  https://example.com  ")).toBe("https://example.com/");
  });
});

describe("slugify", () => {
  it("produces URL-safe slugs", () => {
    expect(slugify("Ledgerline — Bank CSV import")).toBe("ledgerline-bank-csv-import");
    expect(slugify("  Hello, World!  ")).toBe("hello-world");
    expect(slugify("Café résumé")).toBe("cafe-resume");
  });

  it("caps length and removes edge hyphens", () => {
    const slug = slugify("a".repeat(100));
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.startsWith("-")).toBe(false);
    expect(slug.endsWith("-")).toBe(false);
  });

  it("returns an empty string for input with no usable characters", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("formatting", () => {
  it("formats dates without timezone drift", () => {
    expect(formatDate("2026-01-01")).toBe("Jan 1, 2026");
    expect(formatDate(null)).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
  });

  it("formats date ranges for current roles", () => {
    expect(formatDateRange("2023-02-01", null)).toBe("February 2023 — Present");
    expect(formatDateRange("2020-01-01", "2022-06-01")).toBe("January 2020 — June 2022");
  });

  it("formats byte counts", () => {
    expect(formatBytes(0)).toBe("—");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
  });

  it("computes percentages safely", () => {
    expect(percentage(1, 4)).toBe(25);
    expect(percentage(0, 0)).toBe(0);
    expect(percentage(5, 0)).toBe(0);
  });

  it("truncates with an ellipsis without exceeding the limit", () => {
    const result = truncate("abcdefghij", 5);
    expect(result).toBe("abcd…");
    expect(result.length).toBe(5);
    expect(truncate("abc", 5)).toBe("abc");
  });

  it("extracts initials and unique values", () => {
    expect(initials("Jordan Reyes")).toBe("JR");
    expect(initials("  amara  ")).toBe("A");
    expect(unique([1, 1, 2])).toEqual([1, 2]);
  });

  it("parses GitHub repository paths", () => {
    expect(githubRepoPath("https://github.com/demo/pocket-ci.git")).toBe("demo/pocket-ci");
    expect(githubRepoPath("https://gitlab.com/demo/pocket-ci")).toBeNull();
  });
});
