import { expect, test as setup } from "@playwright/test";

/** Synthetic clerk from seed/tenants/tmc.json (no MFA role); password is SEED_DEV_PASSWORD. */
const USERNAME = "tmc.clerk.health";

setup("sign in as a seeded clerk", async ({ page }) => {
  const password = process.env.SEED_DEV_PASSWORD;
  if (!password) throw new Error("Set SEED_DEV_PASSWORD (the value the database was seeded with).");
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Username").fill(USERNAME);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.context().storageState({ path: "e2e/.auth/clerk.json" });
});
