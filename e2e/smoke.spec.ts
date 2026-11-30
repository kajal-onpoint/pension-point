import { expect, test } from "@playwright/test";

test("home page shows the product name and DRAFT banner", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Pension Point" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("DRAFT / SAMPLE");
});
