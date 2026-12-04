import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ImportForm } from "@/components/projects/import-form";
import { ProjectForm } from "@/components/projects/project-form";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, PageHeader } from "@/components/ui/page-header";
import { LinkTabs } from "@/components/ui/link-tabs";
import { requireUser } from "@/lib/auth/session";
import { ensureProfile } from "@/lib/auth/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tabParam = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab = tabParam === "import" ? "import" : "manual";
  const queryParam = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = queryParam?.trim().slice(0, 80) || undefined;

  const user = await requireUser();
  const { store } = await ensureProfile(user);
  const skills = tab === "manual" ? await store.listTechnologies(user.id) : [];

  return (
    <>
      <Breadcrumbs
        items={[{ label: "Projects", href: "/dashboard/projects" }, { label: "New project" }]}
      />

      <PageHeader
        title="New project"
        description="Describe the work in your own words. Repository facts imported from GitHub stay labelled as external; everything else here is yours."
        actions={
          <ButtonLink href="/dashboard/projects" variant="ghost" size="sm">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to projects
          </ButtonLink>
        }
      >
        <LinkTabs
          ariaLabel="Project source"
          current={
            tab === "import" ? "/dashboard/projects/new?tab=import" : "/dashboard/projects/new"
          }
          items={[
            { label: "Create manually", href: "/dashboard/projects/new" },
            { label: "Import from GitHub", href: "/dashboard/projects/new?tab=import" },
          ]}
        />
      </PageHeader>

      {tab === "import" ? <ImportForm query={query} /> : <ProjectForm skills={skills} />}

      <p className="text-fg-subtle max-w-3xl text-[11px] leading-relaxed">
        New projects are private by default. Publishing is a separate, explicit step — either on the
        project itself, or from{" "}
        <Link href="/dashboard/settings" className="text-accent underline-offset-4 hover:underline">
          portfolio settings
        </Link>
        .
      </p>
    </>
  );
}
