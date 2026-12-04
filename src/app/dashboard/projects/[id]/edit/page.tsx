import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/projects/project-form";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth/session";
import { ensureProfile } from "@/lib/auth/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const { store } = await ensureProfile(user);

  const [project, skills] = await Promise.all([
    store.getProject(user.id, id),
    store.listTechnologies(user.id),
  ]);

  if (!project) notFound();

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Projects", href: "/dashboard/projects" },
          { label: project.name, href: `/dashboard/projects/${project.id}` },
          { label: "Edit" },
        ]}
      />

      <PageHeader
        title={`Edit ${project.name}`}
        description="Changes are saved to your account only. Nothing here is published automatically."
        actions={
          <ButtonLink href={`/dashboard/projects/${project.id}`} variant="ghost" size="sm">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to project
          </ButtonLink>
        }
      />

      <ProjectForm project={project} skills={skills} />
    </>
  );
}
