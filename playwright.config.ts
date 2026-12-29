import { defineConfig } from "@playwright/test";

/**
 * Responsive checks run against a LOCAL stack only (in-memory MongoDB +
 * local API/client) — see tests/README.md. This config is never wired into
 * the Vercel build (`npm run build` stays plain `next build`), and
 * Playwright is a devDependency only.
 *
 * Browsers: `npx playwright install chromium`, or set
 * PW_USE_SYSTEM_CHROME=1 to use a locally installed Google Chrome.
 */
export default defineConfig({
  globalSetup: "./tests/global-setup.ts",
  testDir: "./tests",
  testMatch: "responsive.spec.ts",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    viewport: { width: 360, height: 740 },
    screenshot: "only-on-failure",
    ...(process.env.PW_USE_SYSTEM_CHROME ? { channel: "chrome" as const } : {}),
  },
});
