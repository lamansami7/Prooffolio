import { UserRound } from "lucide-react";
import { updateProfileAction } from "@/app/actions/profile";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { Profile } from "@/lib/types";

/** Profile editor. The username is the public portfolio URL, so it says so. */
export function ProfileForm({ profile }: { profile: Profile }) {
  return (
    <section
      aria-labelledby="profile-heading"
      className="border-border bg-surface shadow-card rounded-xl border p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="profile-heading" className="text-fg text-base font-semibold">
            Profile
          </h2>
          <p className="text-fg-muted text-sm">
            How you appear across Prooffolio. This is separate from what visitors see in your
            portfolio.
          </p>
        </div>
        <span className="border-border bg-canvas text-accent flex size-8 shrink-0 items-center justify-center rounded-lg border">
          <UserRound className="size-4" aria-hidden="true" />
        </span>
      </div>

      <ActionForm
        action={updateProfileAction}
        className="mt-4 grid gap-4 sm:grid-cols-2"
        submitLabel="Save profile"
        pendingLabel="Saving…"
        submitSize="sm"
      >
        <Field label="Display name" htmlFor="displayName" required>
          <Input
            id="displayName"
            name="displayName"
            defaultValue={profile.display_name}
            required
            maxLength={80}
            autoComplete="name"
          />
        </Field>
        <Field
          label="Username"
          htmlFor="username"
          required
          hint={
            <>
              Your public URL is{" "}
              <code className="font-mono">/u/{profile.username || "username"}</code>. Lowercase
              letters, numbers and hyphens only.
            </>
          }
        >
          <Input
            id="username"
            name="username"
            defaultValue={profile.username}
            required
            minLength={3}
            maxLength={30}
            autoComplete="username"
            pattern="[a-z0-9][a-z0-9-]*[a-z0-9]"
          />
        </Field>
        <Field label="Headline" htmlFor="headline" optional className="sm:col-span-2">
          <Input
            id="headline"
            name="headline"
            defaultValue={profile.headline ?? ""}
            maxLength={120}
            placeholder="e.g. Backend engineer focused on data integrity"
          />
        </Field>
        <Field label="Location" htmlFor="location" optional>
          <Input
            id="location"
            name="location"
            defaultValue={profile.location ?? ""}
            maxLength={120}
            autoComplete="address-level2"
          />
        </Field>
        <Field label="Website" htmlFor="websiteUrl" optional>
          <Input
            id="websiteUrl"
            name="websiteUrl"
            type="url"
            defaultValue={profile.website_url ?? ""}
            maxLength={2048}
            placeholder="https://"
            autoComplete="url"
          />
        </Field>
        <Field
          label="Bio"
          htmlFor="bio"
          optional
          className="sm:col-span-2"
          hint="Keep it factual: what you build and how you work. Evidence is what convinces people."
        >
          <Textarea
            id="bio"
            name="bio"
            defaultValue={profile.bio ?? ""}
            rows={4}
            maxLength={2000}
          />
        </Field>
      </ActionForm>
    </section>
  );
}
