"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { type ReactNode, useSyncExternalStore } from "react";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}

const subscribe = () => () => {};

/**
 * `false` during SSR and hydration, `true` once the client has taken over.
 *
 * next-themes cannot know the stored theme on the server, so the first client
 * render must match the server's placeholder. A `useEffect` mount flag would
 * work but React 19's lint rules reject setting state in an effect; this
 * external-store read is the hydration-safe equivalent.
 */
function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/**
 * Dark is the primary theme. The toggle cycles dark → light → system.
 */
export function ThemeToggle() {
  const hydrated = useHydrated();
  const { theme, setTheme, resolvedTheme } = useTheme();

  if (!hydrated || !theme || !resolvedTheme) {
    return <div className="size-8" aria-hidden="true" />;
  }

  const nextTheme =
    theme === "system"
      ? "dark"
      : theme === "dark"
        ? "light"
        : theme === "light"
          ? "system"
          : "dark";
  const label =
    nextTheme === "light"
      ? "Switch to light theme"
      : nextTheme === "system"
        ? "Follow system theme"
        : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      className="text-fg-muted hover:border-border hover:bg-surface-hover hover:text-fg inline-flex size-8 items-center justify-center rounded-md border border-transparent transition-colors"
      aria-label={label}
      title={label}
    >
      {theme === "system" ? (
        <Monitor className="size-4" aria-hidden="true" />
      ) : resolvedTheme === "light" ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
