import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Logs each fake account in once and saves storageState under tests/.auth/
 * (git-ignored). Requires the local stack + seed from tests/README.md:
 * an in-memory MongoDB, the API on :5000 and the client on :3000.
 */
const here = join(process.cwd(), "tests");

interface Account {
  email: string;
  name: string;
}
interface Accounts {
  password: string;
  admin: Account;
  buyer: Account;
  pendingSeller: Account;
  seller: Account;
}

export default async function globalSetup() {
  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
  if (!existsSync(join(here, ".seed-ids.json"))) {
    throw new Error("tests/.seed-ids.json missing — run `node tests/seed.mjs` against the local stack first (see tests/README.md)");
  }
  const accounts = JSON.parse(readFileSync(join(here, "accounts.json"), "utf8")) as Accounts;
  mkdirSync(join(here, ".auth"), { recursive: true });

  const browser = await chromium.launch(
    process.env.PW_USE_SYSTEM_CHROME ? { channel: "chrome" } : undefined,
  );
  try {
    for (const key of ["admin", "buyer", "pendingSeller", "seller"] as const) {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
      const page = await ctx.newPage();
      await page.goto(`${baseURL}/login`);
      await page.fill("#login-email", accounts[key].email);
      await page.fill("#login-password", accounts.password);
      await page.locator("form").getByRole("button", { name: "Log in" }).click();
      await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30_000 });
      await ctx.storageState({ path: join(here, ".auth", `${key}.json`) });
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
}
