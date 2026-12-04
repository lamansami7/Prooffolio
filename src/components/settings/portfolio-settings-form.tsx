import { Eye, Globe, Settings2 } from "lucide-react";
import { updatePortfolioSettingsAction } from "@/app/actions/profile";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import type { PortfolioSettings, Profile } from "@/lib/types";

/**
 * Public portfolio settings.
 *
 * Every visibility switch here maps to a server-side filter in the public
 * read path. Unchecking a box never relies on hidden CSS.
 */
export function PortfolioSettingsForm({
  settings,
  profile,
  publicProjectCount,
}: {
  settings: PortfolioSettings;
  profile: Profile;
  publicProjectCount: number;
}) {
  const publicPath = `/u/${profile.username}`;

  return (
    <section
      aria-labelledby="portfolio-heading"
      className="border-border bg-surface shadow-card overflow-hidden rounded-xl border"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-4">
        <div className="space-y-1">
          <h2 id="portfolio-heading" className="text-fg text-base font-semibold">
            Public portfolio
          </h2>
          <p className="text-fg-muted text-sm">
            Choose exactly what a visitor can see. Private projects, private evidence and your email
            are never exposed by default.
          </p>
        </div>
        <span className="border-border bg-canvas text-accent flex size-8 shrink-0 items-center justify-center rounded-lg border">
          <Globe className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div className="border-border bg-canvas/40 border-y px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <span
              className={
                settings.is_published
                  ? "text-success inline-flex items-center gap-1.5 font-medium"
                  : "text-fg-muted inline-flex items-center gap-1.5 font-medium"
              }
            >
              <span
                className={
                  settings.is_published
                    ? "bg-success size-1.5 rounded-full"
                    : "bg-fg-subtle size-1.5 rounded-full"
                }
                aria-hidden="true"
              />
              {settings.is_published ? "Published" : "Not published"}
            </span>
            <span className="text-fg-subtle">·</span>
            <code className="text-fg-muted font-mono text-xs">{publicPath}</code>
            <CopyButton value={publicPath} label="Copy path" />
          </div>
          {settings.is_published ? (
            <ButtonLink href={publicPath} variant="secondary" size="sm">
              <Eye className="size-3.5" aria-hidden="true" />
              View public page
            </ButtonLink>
          ) : (
            <ButtonLink href="/dashboard/projects" variant="ghost" size="sm">
              Manage public projects
            </ButtonLink>
          )}
        </div>
      </div>

      <div className="p-5">
        {publicProjectCount === 0 ? (
          <Alert tone="warning" className="mb-4">
            You have no public projects yet. Publishing now would show an empty portfolio — make at
            least one project public first.
          </Alert>
        ) : null}

        <ActionForm
          action={updatePortfolioSettingsAction}
          className="grid gap-5 sm:grid-cols-2"
          submitLabel="Save portfolio settings"
          pendingLabel="Saving…"
          submitSize="sm"
        >
          <div className="border-border bg-canvas/40 rounded-lg border p-3 sm:col-span-2">
            <Checkbox
              id="isPublished"
              name="isPublished"
              defaultChecked={settings.is_published}
              label="Publish my portfolio"
              description="Anyone with the link can view the sections and projects you enable below. Unchecking takes the page offline; your data is kept."
            />
          </div>

          <Field
            label="Portfolio headline"
            htmlFor="portfolioHeadline"
            optional
            className="sm:col-span-2"
            hint="Defaults to your profile headline when empty."
          >
            <Input
              id="portfolioHeadline"
              name="headline"
              defaultValue={settings.headline ?? ""}
              maxLength={140}
              placeholder="e.g. TypeScript and Postgres, with the receipts"
            />
          </Field>

          <Field
            label="About"
            htmlFor="about"
            optional
            className="sm:col-span-2"
            hint="Plain text. Mention what you build and how you work — avoid unsupported claims."
          >
            <Textarea
              id="about"
              name="about"
              defaultValue={settings.about ?? ""}
              rows={5}
              maxLength={4000}
            />
          </Field>

          <Field
            label="Public contact email"
            htmlFor="contactEmail"
            optional
            hint="Only shown if you also tick “Show my email on my portfolio”."
          >
            <Input
              id="contactEmail"
              name="contactEmail"
              type="email"
              defaultValue={settings.contact_email ?? ""}
              maxLength={254}
              autoComplete="email"
            />
          </Field>

          <div className="flex items-end pb-1">
            <Checkbox
              id="showEmail"
              name="showEmail"
              defaultChecked={settings.show_email}
              label="Show my email on my portfolio"
              description="Off by default. Email addresses attract scrapers; leave this off if you would rather be contacted through GitHub."
            />
          </div>

          <fieldset className="space-y-3 sm:col-span-2">
            <legend className="text-fg flex items-center gap-1.5 text-sm font-semibold">
              <Settings2 className="text-fg-subtle size-3.5" aria-hidden="true" />
              Sections to show
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Checkbox
                id="showAbout"
                name="showAbout"
                defaultChecked={settings.show_about}
                label="About"
                description="Your portfolio bio and summary."
              />
              <Checkbox
                id="showSkills"
                name="showSkills"
                defaultChecked={settings.show_skills}
                label="Skills"
                description="Only skills marked public."
              />
              <Checkbox
                id="showMilestones"
                name="showMilestones"
                defaultChecked={settings.show_milestones}
                label="Milestones"
                description="Progress on public projects."
              />
              <Checkbox
                id="showExperience"
                name="showExperience"
                defaultChecked={settings.show_experience}
                label="Experience"
                description="Only entries marked public."
              />
              <Checkbox
                id="showEducation"
                name="showEducation"
                defaultChecked={settings.show_education}
                label="Education"
                description="Only entries marked public."
              />
              <Checkbox
                id="showCertifications"
                name="showCertifications"
                defaultChecked={settings.show_certifications}
                label="Certifications"
                description="Only entries marked public."
              />
              <Checkbox
                id="showAchievements"
                name="showAchievements"
                defaultChecked={settings.show_achievements}
                label="Achievements"
                description="Only entries marked public."
              />
              <Checkbox
                id="showGithub"
                name="showGithub"
                defaultChecked={settings.show_github}
                label="GitHub profile link"
                description="Links to your connected GitHub account."
              />
            </div>
          </fieldset>

          <Field
            label="SEO title"
            htmlFor="seoTitle"
            optional
            hint="Shown in browser tabs and search results. 70 characters or fewer."
          >
            <Input
              id="seoTitle"
              name="seoTitle"
              defaultValue={settings.seo_title ?? ""}
              maxLength={70}
            />
          </Field>

          <Field
            label="SEO description"
            htmlFor="seoDescription"
            optional
            hint="Used for search and social previews. 200 characters or fewer."
          >
            <Input
              id="seoDescription"
              name="seoDescription"
              defaultValue={settings.seo_description ?? ""}
              maxLength={200}
            />
          </Field>
        </ActionForm>

        {settings.published_at ? (
          <p className="text-fg-subtle mt-4 text-[11px]">
            First published {new Date(settings.published_at).toLocaleDateString("en-US")}.
            Publishing state is checked on the server for every request.
          </p>
        ) : null}
      </div>
    </section>
  );
}
