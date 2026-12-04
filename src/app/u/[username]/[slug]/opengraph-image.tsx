import { ImageResponse } from "next/og";

import { getDataStore } from "@/services/store";

export const alt = "Prooffolio project case study";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

/**
 * Social preview card for a public project.
 *
 * `getPublicProject` enforces publication, project visibility and archive state,
 * so a private project falls back to a brand card with no project details.
 */
export default async function ProjectOpengraphImage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;

  let name = "Prooffolio";
  let owner = "Developer portfolio";
  let summary = "Build Your Work. Prove Your Skills.";
  let category = "Project";
  let technologies: string[] = [];

  try {
    const store = await getDataStore();
    const result = await store.getPublicProject(username, slug);
    if (result) {
      name = result.project.name;
      owner = `@${result.portfolio.profile.username}`;
      category = result.project.category;
      summary =
        result.project.short_description ??
        `A project by ${result.portfolio.profile.display_name}.`;
      technologies = result.project.technology_names.slice(0, 4);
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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
        <div style={{ display: "flex", fontSize: 22, color: "#7c879c" }}>{owner}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", fontSize: 24, color: "#8fa8ff", letterSpacing: 3 }}>
          {category.toUpperCase()}
        </div>
        <div style={{ display: "flex", fontSize: 68, fontWeight: 700, letterSpacing: -2 }}>
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#b6c0d6", lineHeight: 1.35 }}>
          {summary.length > 130 ? `${summary.slice(0, 127)}…` : summary}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 12 }}>
          {technologies.map((technology) => (
            <div
              key={technology}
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
              {technology}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 22, color: "#7c879c" }}>
          Evidence, not adjectives
        </div>
      </div>
    </div>,
    size,
  );
}
