"use server";

import { redirect } from "next/navigation";
import { errorState, successState, type ActionState } from "@/lib/action-state";
import { authenticateDemoUser, authenticateDemoWorkspace, registerDemoUser } from "@/lib/auth/demo";
import { clearDemoSession, establishDemoSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { isDemoMode, siteUrl } from "@/lib/env";
import { str } from "@/lib/form";
import { rateLimit } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation/common";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";
import { headers } from "next/headers";

async function limiterKey(bucket: string): Promise<string> {
  const headerBag = await headers();
  const ip =
    headerBag.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headerBag.get("x-real-ip") ??
    "local";
  return `${bucket}:${ip}`;
}

async function enforce(
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<ActionState | null> {
  const result = rateLimit(await limiterKey(bucket), limit, windowMs);
  if (result.ok) return null;
  return errorState(`Too many attempts. Try again in ${result.retryAfterSeconds} seconds.`);
}

export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limited = await enforce("auth:signin", 10, 60_000);
  if (limited) return limited;

  const parsed = signInSchema.safeParse({
    email: str(formData, "email"),
    password: str(formData, "password"),
  });
  if (!parsed.success) {
    return errorState("Check your email and password.", fieldErrors(parsed.error));
  }

  if (isDemoMode) {
    try {
      const user = await authenticateDemoUser(parsed.data.email, parsed.data.password);
      await establishDemoSession(user);
    } catch (error) {
      return errorState(errorMessage(error, "Email or password is incorrect."));
    }
    redirect("/dashboard");
  }

  const client = await createSupabaseServerClient();
  if (!client)
    return errorState("Supabase is not configured. Add your project credentials to sign in.");

  const { error } = await client.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return errorState("Email or password is incorrect.");
  }
  redirect("/dashboard");
}

export async function signUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limited = await enforce("auth:signup", 6, 60_000);
  if (limited) return limited;

  const parsed = signUpSchema.safeParse({
    displayName: str(formData, "displayName"),
    email: str(formData, "email"),
    password: str(formData, "password"),
  });
  if (!parsed.success) {
    return errorState("Please check the form.", fieldErrors(parsed.error));
  }

  if (isDemoMode) {
    try {
      const user = await registerDemoUser(
        parsed.data.email,
        parsed.data.password,
        parsed.data.displayName,
      );
      await establishDemoSession(user);
    } catch (error) {
      return errorState(errorMessage(error, "Could not create your account."));
    }
    redirect("/dashboard?flash=welcome");
  }

  const client = await createSupabaseServerClient();
  if (!client)
    return errorState("Supabase is not configured. Add your project credentials to sign up.");

  const { data, error } = await client.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard`,
    },
  });
  if (error) {
    return errorState(
      error.message.toLowerCase().includes("already")
        ? "An account with that email already exists. Sign in instead."
        : "Could not create your account. Check the details and try again.",
    );
  }

  if (!data.session) {
    return successState(
      "Check your inbox to confirm your email address, then sign in. You can close this page.",
    );
  }
  redirect("/dashboard?flash=welcome");
}

export async function signOutAction(): Promise<void> {
  if (isDemoMode) {
    await clearDemoSession();
  } else {
    const client = await createSupabaseServerClient();
    await client?.auth.signOut();
  }
  redirect("/");
}

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const limited = await enforce("auth:forgot", 5, 60_000);
  if (limited) return limited;

  const parsed = forgotPasswordSchema.safeParse({ email: str(formData, "email") });
  if (!parsed.success) {
    return errorState("Enter the email address for your account.", fieldErrors(parsed.error));
  }

  if (isDemoMode) {
    return successState(
      "Demo mode has no email delivery, so no reset message was sent. Sign in with the demo workspace, or connect Supabase to enable real password resets.",
    );
  }

  const client = await createSupabaseServerClient();
  if (!client) return errorState("Supabase is not configured.");

  await client.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
  });

  // Always report success so the form cannot be used to discover accounts.
  return successState("If that email has an account, a reset link is on its way.");
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return errorState("Check the form.", fieldErrors(parsed.error));
  }

  if (isDemoMode) {
    return errorState("Password reset is handled by Supabase. Demo accounts have no email inbox.");
  }

  const client = await createSupabaseServerClient();
  if (!client) return errorState("Supabase is not configured.");

  const { error } = await client.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return errorState(
      "That reset link has expired. Request a new one from the forgot-password page.",
    );
  }
  return successState("Password updated. You can now sign in with the new password.");
}

/** One-click sign-in to the seeded demo workspace (demo adapter only). */
export async function demoWorkspaceAction(): Promise<void> {
  if (!isDemoMode) redirect("/login");
  const user = await authenticateDemoWorkspace();
  await establishDemoSession(user);
  // The demo workspace already has projects, so the "add your first project"
  // welcome flash would contradict what the dashboard shows.
  redirect("/dashboard");
}
