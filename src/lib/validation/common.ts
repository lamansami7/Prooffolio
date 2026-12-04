import { z } from "zod";

/** Shared validation primitives. */

export const emailSchema = z
  .string()
  .trim()
  .min(3, "Enter your email address.")
  .max(254, "That email address is too long.")
  .pipe(z.email("Enter a valid email address."));

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name.")
  .max(80, "Keep your name under 80 characters.");

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Usernames need at least 3 characters.")
  .max(30, "Usernames can be at most 30 characters.")
  .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "Use lowercase letters, numbers and hyphens only.");

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, "That URL is too long.")
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a full URL starting with http:// or https://");

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

export const optionalUrl = z
  .union([z.literal(""), httpUrlSchema])
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

export const optionalDate = z
  .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.")])
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

export const currentYear = new Date().getFullYear();

export const yearSchema = z
  .union([z.literal(""), z.coerce.number().int().min(1950).max(2100)])
  .optional()
  .transform((value) => (value === "" || value === undefined ? null : value));

export const listFromForm = z
  .array(z.string().trim().min(1).max(60))
  .max(30, "Add at most 30 items.")
  .optional()
  .transform((value) => value ?? []);

export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    result[key] ??= [];
    result[key].push(issue.message);
  }
  return result;
}
