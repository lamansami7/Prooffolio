import { Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ViewTracker } from "@/components/analytics/view-tracker";
import { EvidenceGallery } from "@/components/portfolio/evidence-gallery";
import { PortfolioHero } from "@/components/portfolio/portfolio-hero";
import {
  AboutSection,
  AchievementsSection,
  CertificationsSection,
  EducationSection,
  ExperienceSection,
  MilestonesSection,
  PortfolioSection,
  SkillsSection,
} from "@/components/portfolio/portfolio-sections";
import { PublicProjectCard } from "@/components/portfolio/public-project-card";
import { ButtonLink } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme";
import { siteUrl } from "@/lib/env";
import { truncate } from "@/lib/utils";
import { getDataStore } from "@/services/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = { params: Promise<{ username: string }> };

/**
 * Public portfolio.
 *
 * `getPublicPortfolio` is the only read path used here. It returns `null` unless
 * the owner has published the portfolio, and it filters every record to the
 * subset that is explicitly public. Nothing private is fetched and then hidden
 * in the UI.
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const store = await getDataStore();
  const portfolio = await store.getPublicPortfolio(username);

  if (!portfolio) {
    return {
      title: "Portfolio not available",
      robots: { index: false, follow: false },
    };
  }

  const { profile, settings } = portfolio;
  const title =
    settings.seo_title?.trim() ||
    `${profile.display_name}${settings.headline ? ` — ${settings.headline}` : ""}`;
  const description =
    settings.seo_description?.trim() ||
    (settings.about ? truncate(settings.about, 160) : undefined) ||
    `Projects, skills and evidence from ${profile.display_name}.`;
  const url = `${siteUrl}/u/${profile.username}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "profile",
      title,
      description,
      url,
      siteName: "Prooffolio",
    },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export default async function PublicPortfolioPage({ params }: PageProps) {
  const { username } = await params;
  const store = await getDataStore();
  const portfolio = await store.getPublicPortfolio(username);
  if (!portfolio) notFound();

  const { profile, settings, skills, projects, evidence, milestones } = portfolio;
  const about = settings.about ?? profile.bio;
  const contactEmail =
    settings.show_email && settings.contact_email ? settings.contact_email : null;

  const featured = projects.filter((project) => project.is_featured);
  const remaining = projects.filter((project) => !project.is_featured);

  const sections: { id: string; label: string; content: ReactNode }[] = [];

  if (settings.show_about && about) {
    sections.push({ id: "about", label: "About", content: <AboutSection about={about} /> });
  }

  if (projects.length > 0) {
    sections.push({
      id: "work",
      label: "Selected work",
      content: (
        <div className="space-y-4">
          {featured.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {featured.map((project, index) => (
                <PublicProjectCard
                  key={project.id}
                  project={project}
                  username={profile.username}
                  featured
                  index={index}
                  className={featured.length === 1 ? "sm:col-span-2" : undefined}
                />
              ))}
            </div>
          ) : null}

          {remaining.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {remaining.map((project, index) => (
                <PublicProjectCard
                  key={project.id}
                  project={project}
                  username={profile.username}
                  index={featured.length + index}
                />
              ))}
            </div>
          ) : null}
        </div>
      ),
    });
  }

  if (evidence.length > 0) {
    sections.push({
      id: "evidence",
      label: "Evidence",
      content: (
        <EvidenceGallery evidence={evidence} projects={projects} username={profile.username} />
      ),
    });
  }

  if (settings.show_milestones && milestones.length > 0) {
    sections.push({
      id: "milestones",
      label: "Milestones",
      content: (
        <MilestonesSection
          milestones={milestones}
          projects={projects}
          evidence={evidence}
          username={profile.username}
        />
      ),
    });
  }

  if (settings.show_skills && skills.length > 0) {
    sections.push({ id: "skills", label: "Skills", content: <SkillsSection skills={skills} /> });
  }

  if (settings.show_experience && portfolio.experience.length > 0) {
    sections.push({
      id: "experience",
      label: "Experience",
      content: <ExperienceSection items={portfolio.experience} />,
    });
  }

  if (settings.show_education && portfolio.education.length > 0) {
    sections.push({
      id: "education",
      label: "Education",
      content: <EducationSection items={portfolio.education} />,
    });
  }

  if (settings.show_certifications && portfolio.certifications.length > 0) {
    sections.push({
      id: "certifications",
      label: "Certifications",
      content: <CertificationsSection items={portfolio.certifications} />,
    });
  }

  if (settings.show_achievements && portfolio.achievements.length > 0) {
    sections.push({
      id: "achievements",
      label: "Achievements",
      content: <AchievementsSection items={portfolio.achievements} />,
    });
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border/70 bg-canvas/85 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="container-page flex h-14 items-center justify-between gap-3">
          <Link
            href="/"
            className="text-fg inline-flex items-center gap-2 rounded-md text-sm font-semibold transition-opacity hover:opacity-85"
            aria-label="Prooffolio home"
          >
            <LogoMark className="size-6" />
            Prooffolio<span className="text-accent">.</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ButtonLink href="/signup" size="sm" variant="secondary">
              Build your own
            </ButtonLink>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        <ViewTracker username={profile.username} path={`/u/${profile.username}`} />
        <PortfolioHero
          profile={profile}
          settings={settings}
          projectCount={projects.length}
          evidenceCount={evidence.length}
          skillCount={settings.show_skills ? skills.length : 0}
        />

        <div className="container-page grid gap-10 py-10 sm:py-12 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14">
          <aside className="hidden lg:block">
            <nav
              aria-label="Portfolio sections"
              className="border-border sticky top-24 space-y-1 border-l pl-4"
            >
              <p className="text-fg-subtle mb-2 text-[10px] font-medium tracking-[0.18em] uppercase">
                On this page
              </p>
              {sections.map((section, index) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="text-fg-muted hover:text-fg flex items-baseline gap-2 rounded py-1 text-xs transition-colors"
                >
                  <span className="text-fg-subtle font-mono text-[10px]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.label}
                </a>
              ))}
              {contactEmail ? (
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-fg-muted hover:text-fg flex items-baseline gap-2 rounded py-1 text-xs transition-colors"
                >
                  <Mail className="size-3" aria-hidden="true" />
                  Contact
                </a>
              ) : null}
            </nav>
          </aside>

          <div className="min-w-0 space-y-10 sm:space-y-12">
            {sections.length === 0 ? (
              <div className="border-border-strong bg-surface/40 rounded-xl border border-dashed p-8 text-center">
                <p className="text-fg text-sm font-medium">This portfolio is still being built</p>
                <p className="text-fg-muted mx-auto mt-1 max-w-md text-sm">
                  {profile.display_name} has published the page but has not made any sections public
                  yet. Check back soon.
                </p>
              </div>
            ) : (
              sections.map((section, index) => (
                <PortfolioSection
                  key={section.id}
                  id={section.id}
                  index={String(index + 1).padStart(2, "0")}
                  title={section.label}
                >
                  {section.content}
                </PortfolioSection>
              ))
            )}

            {contactEmail ? (
              <section
                id="contact"
                aria-labelledby="contact-heading"
                className="border-border bg-surface scroll-mt-24 rounded-2xl border p-6 sm:p-8"
              >
                <h2 id="contact-heading" className="text-fg text-lg font-semibold tracking-tight">
                  Get in touch with {profile.display_name.split(" ")[0]}
                </h2>
                <p className="text-fg-muted mt-1 max-w-xl text-sm leading-relaxed">
                  Contact details are shown because {profile.display_name} chose to publish them on
                  this portfolio.
                </p>
                <ButtonLink href={`mailto:${contactEmail}`} className="mt-4" size="sm">
                  <Mail className="size-4" aria-hidden="true" />
                  {contactEmail}
                </ButtonLink>
              </section>
            ) : null}
          </div>
        </div>
      </main>

      <footer className="border-border bg-canvas-elevated/50 border-t">
        <div className="container-page flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-fg text-sm font-medium">{profile.display_name}</p>
            <p className="text-fg-subtle max-w-md text-xs leading-relaxed">
              Published with Prooffolio.{" "}
              {profile.is_demo
                ? "This is demonstration content shipped with the app, not a real person."
                : "Project details and evidence are supplied by the portfolio owner."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="text-fg-subtle hover:text-fg rounded px-2 py-1 text-xs transition-colors"
            >
              Built with Prooffolio
            </Link>
            <ButtonLink href="/explore" variant="ghost" size="sm">
              Explore developers
            </ButtonLink>
            <ButtonLink href="/signup" size="sm">
              Build your own portfolio
            </ButtonLink>
          </div>
        </div>
      </footer>
    </div>
  );
}
