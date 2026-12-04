import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/analytics/route";
import { resetDemoDatabase, getDemoDatabase } from "@/services/store/demo/database";
import { resetRateLimits } from "@/lib/rate-limit";

function request(body: unknown, overrides: Record<string, string> = {}) {
  return new NextRequest("http://localhost:3000/api/analytics", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      host: "localhost:3000",
      "x-forwarded-for": "203.0.113.42",
      "user-agent": "vitest-browser",
      ...overrides,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  resetDemoDatabase();
  resetRateLimits();
});

describe("POST /api/analytics", () => {
  it("records a view for a published portfolio", async () => {
    const response = await POST(request({ username: "demo", path: "/u/demo", projectSlug: null }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, recorded: true });

    const events = getDemoDatabase().analytics_events;
    expect(events).toHaveLength(1);
    expect(events[0]?.event_type).toBe("portfolio_view");
    expect(events[0]?.path).toBe("/u/demo");
    // No raw IP address may ever be stored.
    expect(JSON.stringify(events[0])).not.toContain("203.0.113.42");
    expect(events[0]?.visitor_hash).toHaveLength(32);
  });

  it("records a project view only for a public project", async () => {
    const ok = await POST(
      request({ username: "demo", path: "/u/demo/ledgerline", projectSlug: "ledgerline" }),
    );
    expect(ok.status).toBe(200);

    const denied = await POST(
      request({ username: "demo", path: "/u/demo/studygraph", projectSlug: "studygraph" }),
    );
    expect(denied.status).toBe(404);
    expect(getDemoDatabase().analytics_events).toHaveLength(1);
  });

  it("rejects cross-origin requests", async () => {
    const response = await POST(
      request({ username: "demo", path: "/u/demo" }, { origin: "https://evil.example.com" }),
    );
    expect(response.status).toBe(403);
    expect(getDemoDatabase().analytics_events).toHaveLength(0);
  });

  it("rejects unpublished portfolios", async () => {
    const { registerDemoUser } = await import("@/lib/auth/demo");
    await registerDemoUser("new-viewer@example.com", "a-long-password", "New Viewer");

    const response = await POST(request({ username: "new-viewer", path: "/u/new-viewer" }));
    expect(response.status).toBe(404);
    expect(getDemoDatabase().analytics_events).toHaveLength(0);
  });

  it("validates the payload and the path", async () => {
    expect((await POST(request({ username: "demo", path: "https://evil.test" }))).status).toBe(422);
    expect((await POST(request({ username: "demo" }))).status).toBe(422);
    expect((await POST(request({ username: "../../etc", path: "/u/x" }))).status).toBe(422);
  });

  it("rate limits repeated requests from one address", async () => {
    let blocked = false;
    for (let index = 0; index < 95; index += 1) {
      const response = await POST(request({ username: "demo", path: "/u/demo" }));
      if (response.status === 429) {
        blocked = true;
        break;
      }
    }
    expect(blocked).toBe(true);
  });
});
