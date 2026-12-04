import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signInAction } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { DemoNotice } from "@/components/auth/demo-notice";
import { PasswordField } from "@/components/auth/password-field";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/field";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your Prooffolio workspace to manage projects, evidence and your portfolio.",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div className="space-y-5">
      <AuthCard
        title="Sign in"
        description="Continue building your evidence-backed portfolio."
        footer={
          <>
            New to Prooffolio?{" "}
            <Link
              href="/signup"
              className="text-accent font-medium underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </>
        }
      >
        <ActionForm
          action={signInAction}
          submitLabel="Sign in"
          pendingLabel="Signing in…"
          submitClassName="w-full"
          className="space-y-4"
        >
          {params.error ? (
            <Alert tone="danger" title="That sign-in link did not work">
              The link may have expired or already been used. Sign in below, or request a new
              password reset email.
            </Alert>
          ) : null}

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
            autoComplete="current-password"
            placeholder="Your password"
            minLength={1}
            hint={
              <>
                Forgot it?{" "}
                <Link
                  href="/forgot-password"
                  className="text-accent underline-offset-4 hover:underline"
                >
                  Reset your password
                </Link>
              </>
            }
          />
        </ActionForm>
      </AuthCard>

      <DemoNotice context="signin" />
    </div>
  );
}
