import type { Metadata } from "next";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Prooffolio" },
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Authorization happens here, on the server, before anything renders.
  const user = await requireUser();
  const { profile, store } = await ensureProfile(user);
  const settings = await store.getPortfolioSettings(user.id);

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_1fr]">
      <DashboardSidebar
        username={profile.username}
        isPublished={settings.is_published}
        isDemo={isDemoMode}
      />
      <div className="flex min-w-0 flex-col">
        <DashboardTopbar
          displayName={profile.display_name}
          email={user.email}
          username={profile.username}
          isDemo={isDemoMode}
        />
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
