import type { Metadata } from "next";
import Link from "next/link";
import { resetPasswordAction } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { DemoNotice } from "@/components/auth/demo-notice";
import { PasswordField } from "@/components/auth/password-field";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Choose a new password for your Prooffolio account.",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <div className="space-y-5">
      <AuthCard
        title="Choose a new password"
        description="This page only works after following a password reset link from your inbox."
        footer={
          <div className="space-y-1">
            <p>
              Need a new link?{" "}
              <Link
                href="/forgot-password"
                className="text-accent font-medium underline-offset-4 hover:underline"
              >
                Request another reset email
              </Link>
            </p>
            <p>
              Already updated it?{" "}
              <Link
                href="/login"
                className="text-accent font-medium underline-offset-4 hover:underline"
              >
                Back to sign in
              </Link>
            </p>
          </div>
        }
      >
        <ActionForm
          action={resetPasswordAction}
          submitLabel="Update password"
          pendingLabel="Updating…"
          submitClassName="w-full"
          className="space-y-4"
          successMessage="Password updated. You can now sign in with the new password."
        >
          <Alert tone="info">
            Reset links expire quickly and can only be used once. If this page reports an expired
            link, request a new one.
          </Alert>

          <PasswordField
            label="New password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            hint="Use at least 8 characters and avoid reusing a password from another site."
          />

          <PasswordField
            label="Confirm new password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Repeat the password"
          />
        </ActionForm>
      </AuthCard>

      <DemoNotice context="reset" />
    </div>
  );
}
