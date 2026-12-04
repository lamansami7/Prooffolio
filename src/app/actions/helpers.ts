import "server-only";

import { requireUserAction, type SessionUser } from "@/lib/auth/session";
import { getDataStore } from "@/services/store";
import type { DataStore } from "@/services/store/types";
import type { ActivityType } from "@/lib/types";

/** Resolve the caller and the adapter in one place so no action forgets a check. */
export async function authed(): Promise<{ user: SessionUser; store: DataStore }> {
  const user = await requireUserAction();
  const store = await getDataStore();
  return { user, store };
}

export function projectPath(id: string): string {
  return `/dashboard/projects/${id}`;
}

/**
 * Activity is a convenience log, never the source of truth.
 * A failure to record it must not roll back the user's actual change.
 */
export async function logActivity(
  store: DataStore,
  userId: string,
  input: {
    type: ActivityType;
    message: string;
    projectId?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    await store.recordActivity(userId, input);
  } catch {
    // Intentionally ignored; see comment above.
  }
}
