import { FlaskConical } from "lucide-react";
import { demoWorkspaceAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { isDemoMode } from "@/lib/env";

/**
 * Demo-mode explanation and one-click access to the seeded workspace.
 *
 * Rendered only when Supabase is not configured. It states plainly what is
 * simulated (email delivery, persistence) instead of implying a live service.
 */
export function DemoNotice({ context = "signin" }: { context?: "signin" | "signup" | "reset" }) {
  if (!isDemoMode) return null;

  return (
    <div className="space-y-3">
      <Alert tone="warning" title="Demo mode — Supabase is not configured">
        <p>
          Accounts and portfolio data live in this server&apos;s memory and reset when it restarts.
          No email is sent in demo mode, including password resets.
        </p>
        {context === "signup" ? (
          <p className="mt-1.5">
            Any email address and a password of 8 or more characters creates a local demo account.
          </p>
        ) : null}
        {context === "reset" ? (
          <p className="mt-1.5">
            Password resets require Supabase email delivery. Use the demo workspace instead.
          </p>
        ) : null}
      </Alert>

      {context !== "reset" ? (
        <form action={demoWorkspaceAction}>
          <SubmitButton
            variant="secondary"
            size="md"
            className="w-full"
            pendingLabel="Opening the workspace…"
          >
            <FlaskConical className="size-4" aria-hidden="true" />
            Open the demo workspace
          </SubmitButton>
        </form>
      ) : null}
    </div>
  );
}
