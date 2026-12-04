import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="space-y-2">
        <p className="text-fg-subtle font-mono text-xs tracking-[0.2em] uppercase">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">We could not find that page</h1>
        <p className="text-fg-muted max-w-md text-sm leading-relaxed">
          The link may be outdated, or the portfolio you are looking for might be private or
          unpublished.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <ButtonLink href="/" variant="primary">
          Back to home
        </ButtonLink>
        <ButtonLink href="/explore" variant="secondary">
          <Compass className="size-4" aria-hidden="true" />
          Explore portfolios
        </ButtonLink>
      </div>
    </div>
  );
}
