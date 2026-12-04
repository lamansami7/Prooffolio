"use client";

import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    // Log the digest only: it correlates with server logs without leaking
    // message details into the browser console.
    if (error.digest) console.error("Unhandled application error", { digest: error.digest });
  }, [error.digest]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="border-danger/30 bg-danger-soft text-danger flex size-11 items-center justify-center rounded-full border">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <div className="space-y-2">
        <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-fg-muted max-w-md text-sm leading-relaxed">
          The page hit an unexpected error. Nothing was lost — try again, or return to the
          dashboard.
        </p>
        {error.digest ? (
          <p className="text-fg-subtle font-mono text-[11px]">Reference: {error.digest}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={reset}>Try again</Button>
        <Button variant="secondary" onClick={() => router.push("/dashboard")}>
          Go to dashboard
        </Button>
      </div>
    </div>
  );
}
