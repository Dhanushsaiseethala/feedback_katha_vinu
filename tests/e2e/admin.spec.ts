import { expect, test } from "@playwright/test";

const ADMIN = { email: "admin@test.local", password: "test-password-123" };

test.describe("admin", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chrome", "the admin panel is checked on desktop");
  });

  test("admin routes are protected", async ({ page, request }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
    expect((await request.get("/api/admin/temples")).status()).toBe(401);
    expect((await request.get("/api/admin/reports?format=csv")).status()).toBe(401);
  });

  test("wrong password is refused", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(/wrong email or password/i)).toBeVisible();
  });

  test("sign in, edit, QR downloads and CSV report", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(ADMIN.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Temples" })).toBeVisible();
    await expect(page.getByText("Needs review")).toHaveCount(10);

    await page.getByRole("row", { name: /Mahanandiswara/ }).getByRole("link", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: /Questions \(10\)/ })).toBeVisible();

    const base = page.url().replace(/\/admin\/temples\/([^/]+).*/, "/api/admin/temples/$1/qr");
    for (const [format, type] of [["png", "image/png"], ["svg", "image/svg+xml"], ["pdf", "application/pdf"]] as const) {
      const res = await page.request.get(`${base}?format=${format}`);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain(type);
      expect((await res.body()).length).toBeGreaterThan(200);
    }

    // Validation: 9 lines are rejected by the server.
    const lines = page.locator("#linesEn");
    const original = await lines.inputValue();
    await lines.fill(original.split("\n").slice(0, 9).join("\n"));
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText(/Exactly 10 lines are required/).first()).toBeVisible();
    await lines.fill(original);

    // YouTube link check (no network in tests: shows a friendly message either way).
    await page.locator("#youtube").fill("https://youtu.be/OX9U4E-GDRA");
    await page.getByRole("button", { name: "Test video" }).click();
    await expect(page.getByRole("status").filter({ hasText: /OX9U4E-GDRA|reach YouTube/ })).toBeVisible();

    const csv = await page.request.get("/api/admin/reports?format=csv");
    expect(csv.headers()["content-type"]).toContain("text/csv");
    const text = await csv.text();
    expect(text).toContain("Temple,Slug,Scans,Videos started,Videos finished,Feedback responses");
    expect(text.split("\r\n").filter(Boolean).length).toBe(11);
  });
});
