import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        className="grid-backdrop pointer-events-none absolute inset-0 opacity-40"
        aria-hidden="true"
      />
      <div
        className="bg-accent/10 pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[40rem] -translate-x-1/2 rounded-full blur-3xl"
        aria-hidden="true"
      />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/"
            className="text-fg-muted hover:text-fg inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to site
          </Link>
        </div>
      </header>

      <main
        id="main"
        className="relative z-10 flex flex-1 items-center justify-center px-5 py-8 sm:px-8"
      >
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="text-fg-subtle relative z-10 px-5 pb-6 text-center text-xs sm:px-8">
        Prooffolio is a portfolio platform. Your private data is never published without an explicit
        choice.
      </footer>
    </div>
  );
}
