import { expect, test } from "@playwright/test";

test("staff shell opens in English with tenant branding and the DRAFT badge", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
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

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("staff pages send you to sign-in, and a wrong password is refused", async ({ page }) => {
    await page.goto("/cases");
    await expect(page).toHaveURL(/\/login\?next=%2Fcases/);
    await page.getByLabel("Username").fill("nobody.synthetic");
    await page.getByLabel("Password").fill("Not-the-right-one-1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("an invite link without its token explains what to do", async ({ page }) => {
    await page.goto("/invite");
    await expect(page.getByRole("heading", { name: "Set up your account" })).toBeVisible();
    await page
      .getByRole("textbox", { name: "New password", exact: true })
      .fill("Synthetic-Pass-2026");
    await page.getByLabel("Confirm new password").fill("Synthetic-Pass-2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText(/invite link is incomplete/)).toBeVisible();
  });
});

test("the clerk sees only the menu items their role allows", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link", { name: "Dashboard" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "UI kit" })).toHaveCount(0);
});
