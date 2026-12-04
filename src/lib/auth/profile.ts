import "server-only";

import type { SessionUser } from "@/lib/auth/session";
import type { Profile } from "@/lib/types";
import { isDemoMode } from "@/lib/env";
import { slugify } from "@/lib/utils";
import { getDataStore } from "@/services/store";
import type { DataStore } from "@/services/store/types";

/**
 * Guarantee a profile exists.
 *
 * Supabase creates one through the `handle_new_user` trigger; this is a
 * defence-in-depth path for accounts created before the trigger existed (or if
 * it was ever disabled). Demo accounts get one at registration.
 */
export async function ensureProfile(
  user: SessionUser,
  store?: DataStore,
): Promise<{ profile: Profile; store: DataStore }> {
  const dataStore = store ?? (await getDataStore());
  const existing = await dataStore.getProfile(user.id);
  if (existing) return { profile: existing, store: dataStore };

  const base = slugify(user.email.split("@")[0] ?? "developer") || "developer";
  let username = base.slice(0, 24);
  let attempt = 1;
  while (await dataStore.usernameTaken(username)) {
    attempt += 1;
    username = `${base.slice(0, 20)}-${attempt}`;
  }

  const profile = await dataStore.createProfile({
    user_id: user.id,
    username,
    display_name: user.email.split("@")[0] ?? "Developer",
  });

  if (!isDemoMode) {
    // Settings and a default resume are created by the same trigger; recreate
    // them defensively so the dashboard never renders against missing rows.
    await dataStore.getPortfolioSettings(user.id).catch(() => undefined);
    await dataStore.getResume(user.id).catch(() => undefined);
  }

  return { profile, store: dataStore };
}
