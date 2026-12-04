import { expect, test } from "@playwright/test";

test.describe("public site", () => {
  test("home page states the product claim and links to real destinations", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Your Work Deserves More Than a Resume\./,
    );
    await expect(
      page.getByText(
        "Turn your projects, technical skills, and development journey into a professional portfolio backed by real evidence.",
      ),
    ).toBeVisible();

    const primary = page.getByRole("link", { name: "Build Your Portfolio" }).first();
    await expect(primary).toHaveAttribute("href", "/signup");
    const secondary = page.getByRole("link", { name: "Explore Developers" }).first();
    await expect(secondary).toHaveAttribute("href", "/explore");

    // The preview must be labelled as sample data rather than implying live metrics.
    await expect(page.getByText(/Interface preview — sample data/i).first()).toBeVisible();
  });

  test("explore only lists published portfolios", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Amara Osei").first()).toBeVisible();
    await expect(page.getByText("Demonstration", { exact: true }).first()).toBeVisible();
  });

  test("a published demo portfolio renders with its public projects", async ({ page }) => {
    await page.goto("/u/demo");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Jordan Reyes");
    await expect(page.getByText(/Demonstration portfolio/i).first()).toBeVisible();
    await expect(page.getByText("Ledgerline").first()).toBeVisible();

    // A private project and its private note must not appear.
    await expect(page.getByText("StudyGraph")).toHaveCount(0);
    await expect(page.getByText(/Extraction quality log/i)).toHaveCount(0);
  });

  test("a private project is not reachable by URL", async ({ page }) => {
    const response = await page.goto("/u/demo/studygraph");
    expect(response?.status()).toBe(404);
  });

  test("private dashboards redirect signed-out visitors to sign in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/dashboard/projects");
    await expect(page).toHaveURL(/\/login/);
  });

  test("pricing does not imply working payments", async ({ page }) => {
    await page.goto("/pricing");
    await expect(page.getByText(/no payment|not purchasable|not available/i).first()).toBeVisible();
  });

  test("generates a PNG social preview for a public portfolio", async ({ request }) => {
    const response = await request.get("/u/demo/opengraph-image");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
    const body = await response.body();
    expect(body.subarray(1, 4).toString()).toBe("PNG");
  });
});
