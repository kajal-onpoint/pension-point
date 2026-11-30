import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    { name: "pp_locale", value: "en", url: baseURL ?? "http://localhost:3000" },
  ]);
});

test("staff shell shows tenant branding and the DRAFT badge", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("header")).toContainText("TMC – Pension Point");
  await expect(page.getByRole("status").first()).toHaveText("DRAFT / SAMPLE");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("language toggle switches to Marathi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "मराठी" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "mr");
  await expect(page.locator("header")).toContainText("ठाणे मनपा – पेन्शन पॉइंट");
});

test("queue rows are keyboard navigable and returning needs a remark", async ({ page }) => {
  await page.goto("/cases");
  const rows = page.locator("tbody tr");
  await rows.first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /PP\/2026\/0139/ })).toBeVisible();
  await page.getByRole("button", { name: "Return" }).click();
  await expect(page.getByText("Write a reason before returning this case")).toBeVisible();
});
