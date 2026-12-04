import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signUpAction } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { DemoNotice } from "@/components/auth/demo-notice";
import { PasswordField } from "@/components/auth/password-field";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/field";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a Prooffolio account and turn your projects, tests and notes into a portfolio backed by evidence.",
  robots: { index: false, follow: false },
};

export default async function SignUpPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div className="space-y-5">
      <AuthCard
        title="Create your account"
        description="Start with one project. Evidence beats adjectives."
        footer={
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-accent font-medium underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </>
        }
      >
        <ActionForm
          action={signUpAction}
          submitLabel="Create account"
          pendingLabel="Creating your account…"
          submitClassName="w-full"
          className="space-y-4"
        >
          <Field label="Display name" htmlFor="displayName" required>
            <Input
              id="displayName"
              name="displayName"
              type="text"
              autoComplete="name"
              required
              minLength={1}
              maxLength={80}
              placeholder="How your name appears on your portfolio"
            />
          </Field>

          <Field label="Email" htmlFor="email" required>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              placeholder="you@example.com"
              spellCheck={false}
            />
          </Field>

          <PasswordField
            label="Password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            hint="Use at least 8 characters. A longer passphrase is stronger than a short, complex password."
          />

          <p className="text-fg-subtle text-xs leading-relaxed">
            Your profile and portfolio are private until you publish them, and you choose which
            projects, evidence and contact details become public.
          </p>
        </ActionForm>
      </AuthCard>

      <DemoNotice context="signup" />
    </div>
  );
}
