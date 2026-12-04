import { describe, expect, it } from "vitest";
import { decryptToken, encryptToken, isEncryptionConfigured } from "@/lib/github/crypto";

describe("GitHub token encryption", () => {
  it("has a valid key configured for tests", () => {
    expect(isEncryptionConfigured()).toBe(true);
  });

  it("round-trips a token", () => {
    const token = "gho_abcdefghijklmnopqrstuvwxyz0123456789";
    const cipher = encryptToken(token);
    expect(cipher).not.toContain(token);
    expect(cipher.startsWith("v1.")).toBe(true);
    expect(decryptToken(cipher)).toBe(token);
  });

  it("uses a fresh IV for every encryption", () => {
    const token = "gho_same-value";
    expect(encryptToken(token)).not.toBe(encryptToken(token));
  });

  it("rejects a tampered ciphertext", () => {
    const cipher = encryptToken("gho_tamper-me");
    const parts = cipher.split(".");
    const data = parts[3]!;
    // Flip the first character of the ciphertext payload.
    parts[3] = (data[0] === "A" ? "B" : "A") + data.slice(1);
    expect(() => decryptToken(parts.join("."))).toThrow();
  });

  it("rejects malformed payloads", () => {
    expect(() => decryptToken("not-a-token")).toThrow();
    expect(() => decryptToken("v2.a.b.c")).toThrow();
  });
});
