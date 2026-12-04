import type { Metadata } from "next";
import { Cpu, Layers, Link2, Lock } from "lucide-react";
import { SkillManager } from "@/components/skills/skill-manager";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ensureProfile } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Skills" };
export const dynamic = "force-dynamic";

export default async function SkillsPage() {
  const user = await requireUser();
  const { store } = await ensureProfile(user);
  const skills = await store.listTechnologies(user.id);

  const categories = new Set(skills.map((skill) => skill.category)).size;
  const linked = skills.filter((skill) => skill.project_count > 0).length;
  const publicCount = skills.filter((skill) => skill.is_public).length;
  const unlinked = skills.length - linked;

  return (
    <>
      <PageHeader
        title="Skills"
        description="A technology list is a claim. Link each skill to the projects where you used it and the claim becomes evidence a visitor can check."
        actions={
          <ButtonLink href="/dashboard/projects" variant="secondary" size="sm">
            <Link2 className="size-3.5" aria-hidden="true" />
            Link skills to projects
          </ButtonLink>
        }
      />

      <Alert tone="info" title="No proficiency scores — on purpose">
        Prooffolio does not label you a beginner, expert or “90% JavaScript”. There is no reliable
        way to measure that, so this page records what you used, where you used it, and the
        last-used date you provide. Visibility is yours to control.
      </Alert>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Skills recorded"
          value={skills.length}
          hint={skills.length === 0 ? "Nothing added yet" : `${categories} categories`}
          icon={Cpu}
          tone="accent"
        />
        <StatCard
          label="Linked to projects"
          value={linked}
          hint={
            skills.length === 0
              ? "Add a skill to get started"
              : `${unlinked} ${unlinked === 1 ? "skill is" : "skills are"} not linked yet`
          }
          icon={Link2}
        />
        <StatCard
          label="Public skills"
          value={publicCount}
          hint="Shown on your portfolio when the portfolio and skills section are public"
          icon={Layers}
          tone="success"
        />
        <StatCard
          label="Private skills"
          value={skills.length - publicCount}
          hint="Kept out of every public read, including the API"
          icon={Lock}
        />
      </div>

      <SkillManager skills={skills} />
    </>
  );
}
