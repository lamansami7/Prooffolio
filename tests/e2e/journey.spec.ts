import { expect, test } from "@playwright/test";

/**
 * Full journey against the demo adapter: register, create and edit a project,
 * upload evidence, import a sample repository, publish the portfolio, then make
 * a public project private again and confirm the public URL stops working.
 *
 * A fresh account is used so mutations cannot disturb the seeded demo portfolio
 * that the other specs assert on. Mutations live in the dev server's memory and
 * disappear when it restarts.
 */
test.describe("new account journey", () => {
  test.setTimeout(120_000);

  test("registers, publishes work, and respects privacy changes", async ({ page }) => {
    const stamp = Date.now().toString().slice(-6);
    const displayName = `E2E Tester ${stamp}`;
    const username = `e2e-tester-${stamp}`;
    const projectName = `Evidence Demo ${stamp}`;
    const editedName = `${projectName} edited`;
    const privateName = `Private Draft ${stamp}`;

    // --- register -------------------------------------------------------
    await page.goto("/signup");
    await page.locator('input[name="displayName"]').fill(displayName);
    await page.locator('input[name="email"]').fill(`e2e-${stamp}@example.com`);
    await page.locator('input[name="password"]').fill("e2e-password-123");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("You are exploring the demo workspace")).toBeVisible();
    await expect(page.getByText("Your portfolio starts with one project")).toBeVisible();

    // --- create a project ----------------------------------------------
    await page.goto("/dashboard/projects/new");
    await page.locator('input[name="name"]').fill(projectName);
    await page
      .locator('textarea[name="shortDescription"]')
      .fill("Created by the end-to-end suite to verify the project lifecycle.");
    await page.locator('select[name="category"]').selectOption({ label: "Web application" });
    await page.getByRole("button", { name: "Create project" }).click();

    await expect(page).toHaveURL(/\/dashboard\/projects\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(projectName);
    const projectUrl = page.url();

    // --- edit it --------------------------------------------------------
    await page.getByRole("link", { name: "Edit project" }).first().click();
    await page.locator('input[name="name"]').fill(editedName);
    await page.getByRole("button", { name: /save/i }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(editedName);

    // --- upload private evidence ---------------------------------------
    await page.goto("/dashboard/evidence");
    await page.locator('input[name="title"]').first().fill(`Test report ${stamp}`);
    await page
      .locator('input[name="file"]')
      .first()
      .setInputFiles({
        name: "report.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("78 unit tests passed\n12 integration tests passed\n"),
      });
    await page.getByRole("button", { name: "Save evidence" }).click();
    await expect(page.getByText(`Test report ${stamp}`).first()).toBeVisible();

    // --- a second, private project -------------------------------------
    await page.goto("/dashboard/projects/new");
    await page.locator('input[name="name"]').fill(privateName);
    await page
      .locator('textarea[name="shortDescription"]')
      .fill("This project stays private and must never appear on the public portfolio.");
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(privateName);

    // --- import a sample repository ------------------------------------
    await page.goto("/dashboard/projects/new?tab=import");
    await expect(
      page.locator("#main").getByText("Sample GitHub data — not a live connection").first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "Import repository" }).click();
    await expect(page).toHaveURL(/\/dashboard\/projects\/[0-9a-f-]{36}/);
    await expect(page.getByText("Retrieved from GitHub").first()).toBeVisible();

    // --- publish the project, then the portfolio -----------------------
    await page.goto(projectUrl);
    await page.getByRole("button", { name: "Publish project" }).click();
    await expect(page.getByRole("button", { name: "Make private" })).toBeVisible();

    await page.goto("/dashboard/settings");
    const publishToggle = page.locator("#isPublished");
    if (!(await publishToggle.isChecked())) {
      await publishToggle.check();
    }
    await page
      .locator("form:has(#isPublished)")
      .getByRole("button", { name: /save/i })
      .first()
      .click();

    // --- the published portfolio shows public work only ----------------
    await page.goto(`/u/${username}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(displayName);
    await expect(page.getByText(editedName).first()).toBeVisible();
    await expect(page.getByText(privateName)).toHaveCount(0);
    await expect(page.getByText(`Test report ${stamp}`)).toHaveCount(0);

    // --- the project case study is reachable ---------------------------
    await page.goto(projectUrl);
    await page.getByRole("link", { name: "View public page" }).click();
    await page.waitForURL(new RegExp(`/u/${username}/`));
    const publicProjectUrl = page.url();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(editedName);

    // --- flipping it private takes the case study offline --------------
    await page.goto(projectUrl);
    await page.getByRole("button", { name: "Make private" }).first().click();
    await expect(page.getByRole("button", { name: "Publish project" })).toBeVisible();

    const response = await page.goto(publicProjectUrl);
    expect(response?.status()).toBe(404);

    await page.goto(`/u/${username}`);
    await expect(page.getByText(editedName)).toHaveCount(0);

    // --- resume export --------------------------------------------------
    const pdf = await page.request.get("/api/resume/pdf?template=classic");
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
    const body = await pdf.body();
    expect(body.subarray(0, 4).toString()).toBe("%PDF");
  });
});
