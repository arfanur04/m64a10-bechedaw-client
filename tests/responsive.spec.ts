import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * No page may scroll sideways: at every viewport the document's scroll
 * width must not exceed the viewport width. Tables may scroll inside
 * their own wrapper. Requires the local stack + seed (tests/README.md);
 * global-setup logs the four fake accounts in once.
 */
const here = join(process.cwd(), "tests");
const state = (role: string) => join(here, ".auth", `${role}.json`);
const ids = JSON.parse(readFileSync(join(here, ".seed-ids.json"), "utf8")) as Record<string, string>;

const PORTRAIT = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 414, height: 896 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
  { width: 1440, height: 900 },
];
const LANDSCAPE = [
  { width: 740, height: 360 },
  { width: 896, height: 414 },
];
const INTERACTION_WIDTHS = [320, 360, 768, 1024, 1440];
const heightFor = (w: number) => PORTRAIT.find((v) => v.width === w)?.height ?? 740;

async function assertNoOverflow(page: Page, label: string) {
  await page.waitForLoadState("domcontentloaded").catch(() => undefined);
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => undefined);
  await page.locator("main").first().waitFor({ state: "visible", timeout: 20_000 }).catch(() => undefined);
  // Client-fetched data can widen the page a moment later (e.g. testimonials),
  // so sample until the scroll width is stable across three reads.
  let prev = -1;
  let stable = 0;
  let dims = { scrollWidth: 0, innerWidth: 0 };
  for (let i = 0; i < 16; i++) {
    dims = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    stable = dims.scrollWidth === prev ? stable + 1 : 0;
    prev = dims.scrollWidth;
    if (stable >= 2) break;
    await page.waitForTimeout(500);
  }
  expect(dims.scrollWidth, `${label}: scrollWidth ${dims.scrollWidth} > viewport ${dims.innerWidth}`).toBeLessThanOrEqual(dims.innerWidth);
}

async function gotoMaybeRetryBounce(page: Page, url: string) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  // Under parallel load the auth endpoints can transiently fail a session
  // lookup and bounce a dashboard page to /login; retry once. The bounce
  // is a client-side redirect, so give it a moment to happen.
  if (url.startsWith("/dashboard")) await page.waitForTimeout(1200);
  if (url.startsWith("/dashboard") && page.url().includes("/login")) {
    await page.waitForTimeout(1500);
    await page.goto(url, { waitUntil: "domcontentloaded" });
  }
}

async function gotoNoOverflow(page: Page, url: string, label: string) {
  await gotoMaybeRetryBounce(page, url);
  await assertNoOverflow(page, `${label} ${url}`);
}

/** Goto + wait for hydration so subsequent clicks hit React handlers. */
async function gotoSettled(page: Page, url: string) {
<<<<<<< HEAD
  await gotoMaybeRetryBounce(page, url);
=======
  await page.goto(url, { waitUntil: "domcontentloaded" });
>>>>>>> be0d3383fbf4d6feada38a020f3c5221792a78b3
  await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => undefined);
}

const PUBLIC_ROUTES = [
  "/",
  "/listings",
  `/listings/${ids.listingId}`,
  `/listings/${ids.longListingId}`,
  "/categories",
  `/categories/${ids.categoryId}`,
  "/about",
  "/contact",
  "/terms",
  "/become-seller",
  "/login",
  "/register",
  "/unauthorized",
  "/payment/success",
  "/payment/cancel",
  `/checkout?listingId=${ids.listingId}`,
];

const BUYER_ROUTES = [
  "/dashboard/user",
  "/dashboard/user/orders",
  `/dashboard/user/orders/${ids.deliveredOrderId}`,
  "/dashboard/user/reviews",
  "/dashboard/user/wishlist",
  "/dashboard/user/profile",
  "/dashboard/user/become-seller",
  `/checkout?listingId=${ids.listingId}`,
];

const PENDING_ROUTES = ["/dashboard/user", "/dashboard/user/become-seller", "/dashboard/user/wishlist"];

const SELLER_ROUTES = [
  "/dashboard/seller",
  "/dashboard/seller/listings",
  "/dashboard/seller/listings/create",
  `/dashboard/seller/listings/${ids.listingId}/edit`,
  "/dashboard/seller/sales",
  `/dashboard/seller/sales/${ids.shippedOrderId}`,
  "/dashboard/seller/purchases",
  `/dashboard/seller/purchases/${ids.sellerPurchaseOrderId}`,
  "/dashboard/seller/wishlist",
  "/dashboard/seller/profile",
];

const ADMIN_ROUTES = [
  "/dashboard/admin",
  "/dashboard/admin/users",
  "/dashboard/admin/sellers",
  "/dashboard/admin/orders",
  "/dashboard/admin/listings",
  "/dashboard/admin/categories",
  "/dashboard/admin/reviews",
  "/dashboard/admin/transactions",
  "/dashboard/admin/profile",
];

for (const vp of PORTRAIT) {
  test.describe(`logged-out ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp });
    for (const route of PUBLIC_ROUTES) {
      test(route, async ({ page }) => {
        await gotoNoOverflow(page, route, "logged-out");
      });
    }
  });

  test.describe(`buyer ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, storageState: state("buyer") });
    for (const route of BUYER_ROUTES) {
      test(route, async ({ page }) => {
        await gotoNoOverflow(page, route, "buyer");
      });
    }
  });

  test.describe(`pending-seller ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, storageState: state("pendingSeller") });
    for (const route of PENDING_ROUTES) {
      test(route, async ({ page }) => {
        await gotoNoOverflow(page, route, "pending-seller");
      });
    }
  });

  test.describe(`seller ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, storageState: state("seller") });
    for (const route of SELLER_ROUTES) {
      test(route, async ({ page }) => {
        await gotoNoOverflow(page, route, "seller");
      });
    }
  });

  test.describe(`admin ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, storageState: state("admin") });
    for (const route of ADMIN_ROUTES) {
      test(route, async ({ page }) => {
        await gotoNoOverflow(page, route, "admin");
      });
    }
  });
}

for (const vp of LANDSCAPE) {
  test.describe(`landscape logged-out ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp });
    for (const route of ["/", "/listings", `/listings/${ids.longListingId}`, "/login", "/register"]) {
      test(route, async ({ page }) => {
        await gotoNoOverflow(page, route, "landscape");
      });
    }
  });
  test.describe(`landscape seller ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, storageState: state("seller") });
    test("/dashboard/seller", async ({ page }) => {
      await gotoNoOverflow(page, "/dashboard/seller", "landscape seller");
    });
    test("/dashboard/seller/listings", async ({ page }) => {
      await gotoNoOverflow(page, "/dashboard/seller/listings", "landscape seller");
    });
  });
  test.describe(`landscape admin ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, storageState: state("admin") });
    test("/dashboard/admin/users", async ({ page }) => {
      await gotoNoOverflow(page, "/dashboard/admin/users", "landscape admin");
    });
    test("/dashboard/admin/orders", async ({ page }) => {
      await gotoNoOverflow(page, "/dashboard/admin/orders", "landscape admin");
    });
  });
}

async function expectBoxWithinViewport(page: Page, box: { x: number; width: number } | null, label: string) {
  expect(box, `${label}: element not found`).not.toBeNull();
  const iw = await page.evaluate(() => window.innerWidth);
  expect(box!.x, `${label}: left ${box!.x} < 0`).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width, `${label}: right ${box!.x + box!.width} > viewport ${iw}`).toBeLessThanOrEqual(iw + 1);
}

for (const w of INTERACTION_WIDTHS) {
  const vp = { width: w, height: heightFor(w) };

  test.describe(`navbar logged-out ${w}px`, () => {
    test.use({ viewport: vp });
    test("hamburger below xl, links at xl+", async ({ page }) => {
      await gotoSettled(page, "/");
      if (w < 1280) {
        const burger = page.getByLabel("Open menu");
        await expect(burger).toBeVisible();
        await burger.click();
        await expect(page.getByLabel("Mobile", { exact: true })).toBeVisible();
      } else {
        await expect(page.getByLabel("Primary")).toBeVisible();
      }
      await assertNoOverflow(page, "navbar");
    });
  });

  test.describe(`header menus buyer ${w}px`, () => {
    test.use({ viewport: vp, storageState: state("buyer") });
    test("account menu + notifications panel", async ({ page }) => {
      await gotoSettled(page, "/");
      await page.getByLabel("Account menu").click();
      await expect(page.getByRole("menu").first()).toBeVisible();
      await assertNoOverflow(page, "account menu");
      await page.getByLabel("Account menu").click();
      await expect(page.getByRole("menu").first()).toBeHidden();
      await page.getByLabel(/notifications/i).click();
      await expect(page.getByText("Open dashboard")).toBeVisible();
      await assertNoOverflow(page, "notifications");
    });
  });

  test.describe(`assistant ${w}px`, () => {
    test.use({ viewport: vp });
    test("assistant panel opens within viewport", async ({ page }) => {
      await gotoSettled(page, "/");
      await page.getByLabel("Open Bechedaw Assistant").click();
      await expect(page.getByRole("region", { name: "Bechedaw Assistant" })).toBeVisible();
      await assertNoOverflow(page, "assistant");
    });
  });

  test.describe(`listings filters ${w}px`, () => {
    test.use({ viewport: vp });
    test("filters toggle (mobile) does not overflow", async ({ page }) => {
      await gotoSettled(page, "/listings");
      if (w < 1024) {
        await page.getByRole("button", { name: /filters/i }).click();
        await expect(page.locator("#filter-search")).toBeVisible();
      }
      await assertNoOverflow(page, "listings filters");
    });
  });

  test.describe(`admin expanded rows ${w}px`, () => {
    test.use({ viewport: vp, storageState: state("admin") });
    test("expanded user panel readable within screen width", async ({ page }) => {
      await gotoSettled(page, "/dashboard/admin/users");
      await page.getByRole("button", { name: "View" }).first().click();
      const panel = page.locator('td[colspan="6"] > div').first();
      await expect(panel).toBeVisible();
      await expectBoxWithinViewport(page, await panel.boundingBox(), "expanded user panel");
      await assertNoOverflow(page, "expanded user");
    });
    test("expanded order panel readable within screen width", async ({ page }) => {
      await gotoSettled(page, "/dashboard/admin/orders");
      await page.getByRole("button", { name: "View" }).first().click();
      const panel = page.locator('td[colspan="7"] > div').first();
      await expect(panel).toBeVisible();
      await expectBoxWithinViewport(page, await panel.boundingBox(), "expanded order panel");
      await assertNoOverflow(page, "expanded order");
    });
  });

  test.describe(`admin modals ${w}px`, () => {
    test.use({ viewport: vp, storageState: state("admin") });
    test("listing detail modal", async ({ page }) => {
      await gotoSettled(page, "/dashboard/admin/listings");
      await page.getByRole("button", { name: /iPhone 12 Pro/ }).first().click();
      const dialog = page.getByRole("dialog").first();
      await expect(dialog).toBeVisible();
      await expectBoxWithinViewport(page, await dialog.boundingBox(), "listing modal");
      await assertNoOverflow(page, "listing modal");
    });
    test("refund confirm dialog", async ({ page }) => {
      await gotoSettled(page, "/dashboard/admin/orders");
      await page.getByRole("button", { name: "Refund" }).first().click();
      await expect(page.getByText("Refund this order?")).toBeVisible();
      await assertNoOverflow(page, "refund dialog");
      await page.getByRole("button", { name: "Keep it" }).click();
    });
  });

  test.describe(`buyer modals + toolbar ${w}px`, () => {
    test.use({ viewport: vp, storageState: state("buyer") });
    test("edit review modal", async ({ page }) => {
      await gotoSettled(page, "/dashboard/user/reviews");
      await page.getByRole("button", { name: /Edit/ }).first().click();
      await expect(page.getByRole("dialog").first()).toBeVisible();
      await assertNoOverflow(page, "edit review modal");
      await page.getByRole("button", { name: "Cancel" }).click();
    });
  });

  test.describe(`table toolbar ${w}px`, () => {
    test.use({ viewport: vp, storageState: state("admin") });
    test("search full-width row below xl", async ({ page }) => {
      await gotoSettled(page, "/dashboard/admin/orders");
      const input = page.locator('input[type="search"]').first();
      await expect(input).toBeVisible();
      if (w < 1280) {
        const ratio = await input.evaluate((el) => {
          const label = el.closest("label")?.getBoundingClientRect();
          const bar = el.closest("label")?.parentElement?.getBoundingClientRect();
          if (!label || !bar) return 0;
          return label.width / bar.width;
        });
        expect(ratio, `search row ratio ${ratio}`).toBeGreaterThanOrEqual(0.98);
      }
      await assertNoOverflow(page, "toolbar");
    });
  });
}

for (const w of [320, 360, 414]) {
  test.describe(`input font-size ${w}px (no iOS zoom)`, () => {
    test.use({ viewport: { width: w, height: heightFor(w) } });
    test("login inputs are 16px", async ({ page }) => {
      await page.goto("/login");
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLInputElement>("input, select, textarea")]
          .filter((el) => !["hidden", "checkbox", "radio"].includes(el.type))
          .filter((el) => el.getBoundingClientRect().width > 0)
          .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
          .map((el) => el.id || el.getAttribute("aria-label") || el.tagName),
      );
      expect(bad, `inputs under 16px: ${bad.join(", ")}`).toEqual([]);
    });
  });

  test.describe(`seller form font-size ${w}px`, () => {
    test.use({ viewport: { width: w, height: heightFor(w) }, storageState: state("seller") });
    test("listing create inputs are 16px", async ({ page }) => {
      await page.goto("/dashboard/seller/listings/create");
      await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => undefined);
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLInputElement>("input, select, textarea")]
          .filter((el) => !["hidden", "checkbox", "radio"].includes(el.type))
          .filter((el) => el.getBoundingClientRect().width > 0)
          .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
          .map((el) => el.id || el.getAttribute("aria-label") || el.tagName),
      );
      expect(bad, `inputs under 16px: ${bad.join(", ")}`).toEqual([]);
    });
  });
}
