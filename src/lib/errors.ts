/**
 * Typed application errors.
 *
 * Server actions translate these into user-facing form errors; route handlers
 * translate them into status codes. Messages are written to be safe to show:
 * they never include stack traces, SQL, tokens or other users' data.
 */

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    options: { code?: string; status?: number; fieldErrors?: Record<string, string[]> } = {},
  ) {
    super(message);
    this.name = "AppError";
    this.code = options.code ?? "app_error";
    this.status = options.status ?? 400;
    this.fieldErrors = options.fieldErrors;
  }
}

export class ValidationError extends AppError {
  constructor(
    message = "Please check the highlighted fields.",
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message, { code: "validation_error", status: 422, fieldErrors });
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "You need to sign in to do that.") {
    super(message, { code: "unauthorized", status: 401 });
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have access to that resource.") {
    super(message, { code: "forbidden", status: 403 });
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "We could not find that item.") {
    super(message, { code: "not_found", status: 404 });
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, { code: "conflict", status: 409 });
    this.name = "ConflictError";
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests. Please wait a moment and try again.") {
    super(message, { code: "rate_limited", status: 429 });
    this.name = "RateLimitError";
  }
}

export class ConfigurationError extends AppError {
  constructor(message: string) {
    super(message, { code: "not_configured", status: 503 });
    this.name = "ConfigurationError";
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/** Safe message for any thrown value. */
export function errorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error && process.env.NODE_ENV !== "production") return error.message;
  return fallback;
}
