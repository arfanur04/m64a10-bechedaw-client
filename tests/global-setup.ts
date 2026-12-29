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
      // Sign in through the auth API (captures the session cookie into the
<<<<<<< HEAD
      // context) — faster and sturdier than driving the login form. Verify
      // the captured cookie really resolves to this user (the auth API
      // rate-limits bursts of sign-ins, which can otherwise leave a stale
      // or empty state behind).
      let ok = false;
      for (let attempt = 1; attempt <= 8 && !ok; attempt++) {
=======
      // context) — faster and sturdier than driving the login form.
      let ok = false;
      for (let attempt = 1; attempt <= 5 && !ok; attempt++) {
>>>>>>> be0d3383fbf4d6feada38a020f3c5221792a78b3
        const res = await ctx.request.post(`${baseURL}/api/auth/sign-in/email`, {
          data: { email: accounts[key].email, password: accounts.password },
          headers: { origin: baseURL },
        });
<<<<<<< HEAD
        if (res.ok()) {
          const gs = await ctx.request.get(`${baseURL}/api/auth/get-session`);
          const user = gs.ok() ? ((await gs.json()) as { user?: { email?: string } } | null)?.user : undefined;
          ok = user?.email === accounts[key].email;
        }
        if (!ok && attempt < 8) await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
      if (!ok) throw new Error(`sign-in/session verification failed for ${key} after retries (rate limited?)`);
=======
        ok = res.ok();
        if (!ok && attempt < 5) await new Promise((r) => setTimeout(r, 1500 * attempt));
        if (!ok && attempt === 5) throw new Error(`sign-in failed for ${key}: HTTP ${res.status()}`);
      }
>>>>>>> be0d3383fbf4d6feada38a020f3c5221792a78b3
      await ctx.storageState({ path: join(here, ".auth", `${key}.json`) });
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
}
