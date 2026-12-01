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

test("a clerk opens a case through the case papers and calculates it", async ({ page }) => {
  await page.goto("/cases/new");
  await page.getByLabel("Department").selectOption({ index: 1 });
  await page.getByLabel("Pay commission at the event date").selectOption("7PC");
  await page.getByLabel("Application date").fill("2026-11-01");
  await page.getByLabel("Employee ID").fill("E-E2E-01");
  await page.getByLabel("Employee name (English)").fill("Synthetic E2E Person");
  await page.getByLabel("Date of birth").fill("1968-11-20");
  await page.getByLabel("Date of joining this body").fill("1990-03-12");
  await page.getByLabel("Date of retirement").fill("2026-11-30");
  await page.getByRole("button", { name: "Create case and continue" }).click();
  await expect(page).toHaveURL(/\/cases\/[^/]+\/intake\?step=personal/);
  await expect(page.getByRole("heading", { name: /Synthetic E2E Person/ })).toBeVisible();

  // pay: last pay certificate, then the averaging window filled from it
  const steps = page.getByRole("navigation", { name: "Steps of the case papers" });
  await steps.getByRole("button", { name: /Pay/ }).click();
  await page.getByLabel("Level / pay band / scale").fill("S-15");
  await page.getByLabel("Basic pay / pay in band").fill("72100");
  await page.getByRole("button", { name: /Fill the 10 months/ }).click();
  await page.getByRole("button", { name: "Copy pay at retirement to every month" }).click();
  await expect(page.getByText(/Average emoluments: ₹72,100/)).toBeVisible();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText(/Draft saved at/)).toBeVisible();

  // review lists what is still missing; the case cannot be submitted until it is complete
  await steps.getByRole("button", { name: /Review/ }).click();
  await expect(page.getByText(/items? missing/).first()).toBeVisible();
  await page.getByRole("link", { name: "Open the case" }).click();
  await expect(page.getByRole("heading", { name: "Synthetic E2E Person" })).toBeVisible();
  await page.getByRole("button", { name: "Run calculation" }).click();
  await expect(page.getByRole("term").filter({ hasText: "Basic pension" })).toBeVisible();

  await page.goto("/cases/all");
  await page.locator("tbody tr", { hasText: "Synthetic E2E Person" }).first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Synthetic E2E Person" })).toBeVisible();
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
