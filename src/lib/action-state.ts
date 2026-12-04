/** Shared shape returned by every server action. Safe to import from client components. */
export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export const idleState: ActionState = { status: "idle" };

export function successState(message: string): ActionState {
  return { status: "success", message };
}

export function errorState(message: string, fieldErrors?: Record<string, string[]>): ActionState {
  return { status: "error", message, fieldErrors };
}

/** Field errors rendered as a readable list above a form. */
export function flattenFieldErrors(fieldErrors?: Record<string, string[]>): string[] {
  if (!fieldErrors) return [];
  return Object.entries(fieldErrors).flatMap(([field, messages]) =>
    messages.map((message) => `${prettifyField(field)}: ${message}`),
  );
}

function prettifyField(field: string): string {
  return field
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (character) => character.toUpperCase());
}
