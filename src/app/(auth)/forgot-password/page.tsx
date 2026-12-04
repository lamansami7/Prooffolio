import type { Metadata } from "next";
import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { DemoNotice } from "@/components/auth/demo-notice";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/field";
import { isDemoMode } from "@/lib/env";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a password reset link for your Prooffolio account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-5">
      <AuthCard
        title="Reset your password"
        description="Enter the email address on your account and we will send a reset link if it exists."
        footer={
          <>
            Remembered it?{" "}
            <Link
              href="/login"
              className="text-accent font-medium underline-offset-4 hover:underline"
            >
              Back to sign in
            </Link>
          </>
        }
      >
        <ActionForm
          action={forgotPasswordAction}
          submitLabel="Send reset link"
          pendingLabel="Requesting a link…"
          submitClassName="w-full"
          className="space-y-4"
          footerNote={
            isDemoMode ? (
              <span className="text-fg-subtle text-xs">No email is sent in demo mode.</span>
            ) : (
              <span className="text-fg-subtle text-xs">
                For security, we do not confirm whether an account exists.
              </span>
            )
          }
        >
          <Field
            label="Email"
            htmlFor="email"
            required
            hint="Use the address you signed up with. Reset links expire after a short time."
          >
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
        </ActionForm>
      </AuthCard>

      <DemoNotice context="reset" />
    </div>
  );
}
