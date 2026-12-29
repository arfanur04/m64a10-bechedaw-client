# Responsive Playwright checks (local only)

These tests assert that no page scrolls sideways at phone/tablet/desktop
widths. They need a **local** stack: in-memory MongoDB + the API server +
this client. **Never** point them at the live Atlas database, and never
enable live Stripe / Cloudinary / Gemini keys — leave those keys empty so
no external calls are made (checkout payment creation, assistant chat send
and image uploads are out of scope for these checks).

## Run it

1. Start a local/in-memory MongoDB and note its URI (host must be
   `127.0.0.1` / `localhost`). Example with the API server's
   `mongodb-memory-server` (single-node replica set), from the server repo:

   ```js
   const { MongoMemoryReplSet } = require("mongodb-memory-server");
   const repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
   console.log(repl.getUri("bechedaw-test")); // mongodb://127.0.0.1:<port>/bechedaw-test
   ```

2. Start the API server (sibling repo `../m64a10-bechedaw-server`) with
   env **overrides in the process environment** (they win over its `.env`;
   do not edit `.env` files for tests):

   ```powershell
   $env:MONGODB_URI = "mongodb://127.0.0.1:<port>/bechedaw-test"
   $env:MONGODB_DB = "bechedaw-test"
   $env:PORT = "5000"
   $env:CLIENT_URL = "http://localhost:3000"
   $env:BETTER_AUTH_URL = "http://localhost:3000"
   $env:STRIPE_SECRET_KEY = ""; $env:CLOUDINARY_API_SECRET = ""; $env:GEMINI_API_KEY = ""
   npm run dev   # in ../m64a10-bechedaw-server
   ```

3. Start this client the same way (overrides win over `.env.local`):

   ```powershell
   $env:MONGODB_URI = "mongodb://127.0.0.1:<port>/bechedaw-test"
   $env:MONGODB_DB = "bechedaw-test"
   npm run dev
   ```

   Both sides share one database name; the auth secret must match the one
   the client has always used locally (leave `BETTER_AUTH_SECRET` as-is in
   `.env.local` — only override the Mongo/API variables).

4. Seed fake accounts + long-string fixtures (refuses non-localhost hosts):

   ```powershell
   $env:TEST_MONGODB_URI = "mongodb://127.0.0.1:<port>/bechedaw-test"
   node tests/seed.mjs
   ```

   Creates admin / buyer (very long email) / pending seller / approved
   seller (`tests/accounts.json`, fake password `Testpass1`), categories,
   listings (incl. a very long title), orders, payments, reviews,
   applications and notifications. Writes `tests/.seed-ids.json`
   (git-ignored) for the spec.

5. Install browsers once: `npx playwright install chromium`
   (or set `PW_USE_SYSTEM_CHROME=1` to use a locally installed Chrome).

6. Run:

   ```powershell
   $env:PW_USE_SYSTEM_CHROME = "1"
   npx playwright test
   ```

The spec (`tests/responsive.spec.ts`) checks every route at
320/360/414/768/820/1024/1180/1440px (plus landscape variants for key
routes), all four fake account types, and the interactive surfaces
(hamburger/account/notification/assistant panels, filters, modals,
expanded table rows): `document.documentElement.scrollWidth` must not
exceed the viewport width.
