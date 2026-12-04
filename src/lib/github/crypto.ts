import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { ConfigurationError } from "@/lib/errors";
import { tokenEncryptionKey } from "@/lib/env";

/**
 * GitHub access tokens are encrypted before they touch the database.
 *
 * Format: `v1.<iv>.<authTag>.<ciphertext>` with base64url segments. AES-256-GCM
 * provides confidentiality and tamper detection; a decryption failure is
 * treated as a revoked token rather than an empty one.
 */

const ALGORITHM = "aes-256-gcm";
let cachedKey: Buffer | null = null;

function key(): Buffer {
  if (cachedKey) return cachedKey;
  const raw = tokenEncryptionKey;
  if (!raw) {
    throw new ConfigurationError(
      "TOKEN_ENCRYPTION_KEY is required to store GitHub tokens. Generate one with: " +
        "node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"",
    );
  }

  let buffer: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    buffer = Buffer.from(raw, "hex");
  } else {
    buffer = Buffer.from(raw, "base64");
  }

  if (buffer.length !== 32) {
    throw new ConfigurationError(
      "TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes (64 hex characters or base64).",
    );
  }
  cachedKey = buffer;
  return buffer;
}

export function encryptToken(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptToken(payload: string): string {
  const [version, ivPart, tagPart, dataPart] = payload.split(".");
  if (version !== "v1" || !ivPart || !tagPart || !dataPart) {
    throw new ConfigurationError("The stored GitHub token could not be read. Reconnect GitHub.");
  }

  try {
    const decipher = createDecipheriv(ALGORITHM, key(), Buffer.from(ivPart, "base64url"));
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(dataPart, "base64url")),
      decipher.final(),
    ]);
    return plaintext.toString("utf8");
  } catch {
    throw new ConfigurationError(
      "The stored GitHub token could not be decrypted. Reconnect GitHub to store a fresh token.",
    );
  }
}

export function isEncryptionConfigured(): boolean {
  try {
    key();
    return true;
  } catch {
    return false;
  }
}
