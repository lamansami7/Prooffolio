"use server";

import { revalidatePath } from "next/cache";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { errorMessage } from "@/lib/errors";
import { checkbox, str } from "@/lib/form";
import { fieldErrors } from "@/lib/validation/common";
import { portfolioSettingsSchema, profileSchema } from "@/lib/validation/schemas";
import { authed, logActivity } from "@/app/actions/helpers";

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = profileSchema.safeParse({
    displayName: str(formData, "displayName"),
    username: str(formData, "username"),
    headline: str(formData, "headline"),
    bio: str(formData, "bio"),
    location: str(formData, "location"),
    websiteUrl: str(formData, "websiteUrl"),
  });
  if (!parsed.success) {
    return errorState("Please check the profile details.", fieldErrors(parsed.error));
  }

  try {
    const before = await store.getProfile(user.id);
    await store.updateProfile(user.id, {
      display_name: parsed.data.displayName,
      username: parsed.data.username,
      headline: parsed.data.headline,
      bio: parsed.data.bio,
      location: parsed.data.location,
      website_url: parsed.data.websiteUrl,
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    revalidatePath("/explore");
    if (before && before.username !== parsed.data.username) {
      revalidatePath(`/u/${before.username}`);
    }
    revalidatePath(`/u/${parsed.data.username}`);
    return successState("Profile updated.");
  } catch (error) {
    return errorState(errorMessage(error, "Could not update your profile."));
  }
}

export async function updatePortfolioSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const parsed = portfolioSettingsSchema.safeParse({
    isPublished: checkbox(formData, "isPublished"),
    headline: str(formData, "headline"),
    about: str(formData, "about"),
    showAbout: checkbox(formData, "showAbout"),
    showEmail: checkbox(formData, "showEmail"),
    contactEmail: str(formData, "contactEmail"),
    showEducation: checkbox(formData, "showEducation"),
    showExperience: checkbox(formData, "showExperience"),
    showCertifications: checkbox(formData, "showCertifications"),
    showAchievements: checkbox(formData, "showAchievements"),
    showSkills: checkbox(formData, "showSkills"),
    showMilestones: checkbox(formData, "showMilestones"),
    showGithub: checkbox(formData, "showGithub"),
    seoTitle: str(formData, "seoTitle"),
    seoDescription: str(formData, "seoDescription"),
  });
  if (!parsed.success) {
    return errorState("Please check the portfolio settings.", fieldErrors(parsed.error));
  }

  try {
    const profile = await store.getProfile(user.id);
    await store.updatePortfolioSettings(user.id, {
      is_published: parsed.data.isPublished,
      headline: parsed.data.headline,
      about: parsed.data.about,
      show_about: parsed.data.showAbout,
      show_email: parsed.data.showEmail,
      contact_email: parsed.data.contactEmail,
      show_education: parsed.data.showEducation,
      show_experience: parsed.data.showExperience,
      show_certifications: parsed.data.showCertifications,
      show_achievements: parsed.data.showAchievements,
      show_skills: parsed.data.showSkills,
      show_milestones: parsed.data.showMilestones,
      show_github: parsed.data.showGithub,
      seo_title: parsed.data.seoTitle,
      seo_description: parsed.data.seoDescription,
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    revalidatePath("/explore");
    if (profile) revalidatePath(`/u/${profile.username}`);
    return successState(
      parsed.data.isPublished
        ? "Portfolio settings saved and published."
        : "Portfolio settings saved.",
    );
  } catch (error) {
    return errorState(errorMessage(error, "Could not save the portfolio settings."));
  }
}

export async function setPortfolioPublishedAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, store } = await authed();
  const publish = str(formData, "publish") === "true";

  try {
    const profile = await store.getProfile(user.id);
    if (!profile) return errorState("Your profile is missing. Reload the page and try again.");

    if (publish) {
      const projects = await store.listProjects(user.id, {
        visibility: "public",
        includeArchived: false,
      });
      if (projects.length === 0) {
        return errorState(
          "Make at least one project public before publishing, otherwise visitors will see an empty portfolio.",
        );
      }
    }

    await store.updatePortfolioSettings(user.id, { is_published: publish });
    await logActivity(store, user.id, {
      type: publish ? "portfolio_published" : "portfolio_unpublished",
      message: publish ? "Published the public portfolio" : "Unpublished the public portfolio",
    });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    revalidatePath("/explore");
    revalidatePath(`/u/${profile.username}`);
    return successState(
      publish
        ? `Portfolio published at /u/${profile.username}.`
        : "Portfolio unpublished. The public page no longer resolves.",
    );
  } catch (error) {
    return errorState(errorMessage(error, "Could not change the publishing state."));
  }
}
