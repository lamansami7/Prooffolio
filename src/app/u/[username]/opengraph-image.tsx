import { ImageResponse } from "next/og";

import { getDataStore } from "@/services/store";

export const alt = "Prooffolio developer portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

/**
 * Social preview card for a public portfolio.
 *
 * Only published data is read (`getPublicPortfolio` returns null otherwise), so
 * an unpublished username gets a plain brand card rather than leaking content.
 * Any configuration error falls back to the same card instead of a broken image.
 */
export default async function PortfolioOpengraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  let name = "Prooffolio";
  let headline = "Build Your Work. Prove Your Skills.";
  let handle = "prooffolio";
  let skills: string[] = [];

  try {
    const store = await getDataStore();
    const portfolio = await store.getPublicPortfolio(username);
    if (portfolio) {
      name = portfolio.profile.display_name;
      handle = portfolio.profile.username;
      headline =
        portfolio.settings.headline ??
        portfolio.profile.headline ??
        "A developer portfolio built on evidence, not adjectives.";
      skills = portfolio.skills.slice(0, 4).map((skill) => skill.name);
    }
  } catch {
    // Fall back to the brand card.
  }

  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#070a11",
        color: "#f4f6fb",
        padding: "64px 72px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 56,
            height: 56,
            borderRadius: 16,
            background: "#1b2440",
            border: "1px solid #2c3a63",
            color: "#8fa8ff",
            fontSize: 32,
            fontWeight: 700,
          }}
        >
          P
        </div>
        <div style={{ display: "flex", fontSize: 26, fontWeight: 600, letterSpacing: -0.5 }}>
          Prooffolio<span style={{ color: "#8fa8ff" }}>.</span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 26, color: "#8fa8ff" }}>@{handle}</div>
        <div style={{ display: "flex", fontSize: 68, fontWeight: 700, letterSpacing: -2 }}>
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#b6c0d6", lineHeight: 1.35 }}>
          {headline.length > 120 ? `${headline.slice(0, 117)}…` : headline}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 12 }}>
          {skills.map((skill) => (
            <div
              key={skill}
              style={{
                display: "flex",
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid #2c3a63",
                background: "#111827",
                color: "#b6c0d6",
                fontSize: 22,
              }}
            >
              {skill}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 22, color: "#7c879c" }}>
          Projects · evidence · milestones
        </div>
      </div>
    </div>,
    size,
  );
}
