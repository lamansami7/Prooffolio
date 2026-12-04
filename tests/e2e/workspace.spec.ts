import { expect, test } from "@playwright/test";

/**
 * End-to-end coverage of the core workspace flow against the demo adapter:
 * sign in, create a project, see it in the list, and export a resume.
 *
 * The suite never contacts Supabase or GitHub, so it is safe to run in CI.
 */
test.describe("workspace", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /open the demo workspace/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("signs in to the demo workspace and shows real aggregated data", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back");
    await expect(page.getByText("You are exploring the demo workspace")).toBeVisible();
    await expect(page.getByText("Ledgerline").first()).toBeVisible();
  });

  test("creates a project and lists it", async ({ page }) => {
    await page.goto("/dashboard/projects/new");

    await page.locator('input[name="name"]').fill("E2E Verification Project");
    await page
      .locator('textarea[name="shortDescription"]')
      .fill("A project created by the automated browser check to verify the create flow.");
    await page.locator('select[name="category"]').selectOption({ label: "Web application" });

    await page.getByRole("button", { name: "Create project" }).click();

    await expect(page).toHaveURL(/\/dashboard\/projects\/[0-9a-f-]{36}/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("E2E Verification Project");

    await page.goto("/dashboard/projects");
    await expect(page.getByText("E2E Verification Project").first()).toBeVisible();
  });

  test("restoring an archived project keeps its real status", async ({ page }) => {
    await page.goto("/dashboard/projects/new");

    await page.locator('input[name="name"]').fill("Archive Status Project");
    await page
      .locator('textarea[name="shortDescription"]')
      .fill("Checks that archiving and restoring never rewrites the project status.");
    await page.locator('select[name="category"]').selectOption({ label: "Web application" });
    await page.locator('select[name="status"]').selectOption("planning");
    await page.getByRole("button", { name: "Create project" }).click();

    await expect(page).toHaveURL(/\/dashboard\/projects\/[0-9a-f-]{36}/, { timeout: 15_000 });
    await expect(page.getByText("Planning", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Archive", exact: true }).click();
    await expect(page.getByRole("button", { name: "Restore project" })).toBeVisible();
    await expect(page.getByText("Archived", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Restore project" }).click();
    await expect(page.getByRole("button", { name: "Restore project" })).toBeHidden();
    await expect(page.getByText("Planning", { exact: true }).first()).toBeVisible();
  });

  test("exports a PDF resume", async ({ page }) => {
    const response = await page.request.get("/api/resume/pdf?template=classic");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    expect(response.headers()["content-disposition"]).toContain("attachment");
    const body = await response.body();
    expect(body.subarray(0, 4).toString()).toBe("%PDF");
  });

  test("explore shows the owner's portfolio after publishing", async ({ page }) => {
    await page.goto("/u/demo");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Jordan Reyes");
  });
});
