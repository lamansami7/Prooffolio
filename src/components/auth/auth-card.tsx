import type { ReactNode } from "react";

/**
 * Shared shell for the authentication screens.
 *
 * The `(auth)` layout provides the brand mark, theme toggle and page frame; this
 * panel only owns the heading, the form area and the footer links so every
 * screen has identical rhythm.
 */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="auth-title"
      className="border-border bg-surface shadow-card rounded-xl border p-6 sm:p-7"
    >
      <header className="space-y-1.5">
        <h1 id="auth-title" className="text-fg text-xl font-semibold tracking-tight">
          {title}
        </h1>
        <p className="text-fg-muted text-sm leading-relaxed">{description}</p>
      </header>

      <div className="mt-6">{children}</div>

      {footer ? (
        <div className="border-border text-fg-muted mt-6 border-t pt-4 text-sm leading-relaxed">
          {footer}
        </div>
      ) : null}
    </section>
  );
}
