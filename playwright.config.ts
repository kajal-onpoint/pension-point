import { defineConfig, devices } from "@playwright/test";

/**
 * The staff pages need a signed-in session, so e2e starts the API as well as the web app and
 * signs in once as a seeded synthetic clerk (see e2e/auth.setup.ts). The database must be
 * migrated and seeded with SEED_DEV_PASSWORD first (CI does this).
 */
const appDatabaseUrl = process.env.E2E_APP_DATABASE_URL ?? process.env.TEST_APP_DATABASE_URL;

export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "off",
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      dependencies: ["setup"],
      testIgnore: /auth\.setup\.ts/,
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/clerk.json" },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter @pp/api start",
      url: "http://localhost:4000/api/v1/health",
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        NODE_ENV: "test",
        AUTH_COOKIE_SECURE: "false",
        ...(appDatabaseUrl ? { APP_DATABASE_URL: appDatabaseUrl } : {}),
      },
    },
    {
      command: "pnpm --filter @pp/web start",
      url: "http://localhost:3000/login",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
