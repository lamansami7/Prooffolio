import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/ui/theme";
import { ToastProvider } from "@/components/ui/toast";
import { siteUrl } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Prooffolio — Build Your Work. Prove Your Skills.",
    template: "%s · Prooffolio",
  },
  description:
    "Turn your projects, technical skills and development journey into a professional portfolio backed by real evidence.",
  applicationName: "Prooffolio",
  authors: [{ name: "Prooffolio" }],
  keywords: [
    "developer portfolio",
    "project evidence",
    "software engineering portfolio",
    "resume builder",
    "GitHub portfolio",
  ],
  openGraph: {
    type: "website",
    siteName: "Prooffolio",
    title: "Prooffolio — Build Your Work. Prove Your Skills.",
    description:
      "A developer portfolio built on evidence: projects, tests, releases and the decisions behind them.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Prooffolio — Build Your Work. Prove Your Skills.",
    description:
      "Turn your projects, technical skills and development journey into a professional portfolio backed by real evidence.",
  },
  robots: { index: true, follow: true },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070a11" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8fb" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className="bg-canvas text-fg min-h-dvh antialiased">
        <ThemeProvider>
          <ToastProvider>
            <a
              href="#main"
              className="focus:border-border-strong focus:bg-surface focus:text-fg sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:border focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
            >
              Skip to main content
            </a>
            {children}
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
