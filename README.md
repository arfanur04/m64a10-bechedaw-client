# Bechedaw.com — Web App (Client)

Frontend for **Bechedaw.com**, a marketplace for pre-owned goods in Bangladesh (prices in BDT, shown as ৳). Built with Next.js (App Router), TypeScript, HeroUI v3, Tailwind CSS v4 and Better Auth. The marketplace API is a separate Express + TypeScript server (`../m64a10-bechedaw-server`); this app runs **Better Auth** (MongoDB adapter + JWT plugin) and talks to the API with the Better Auth JWT (`Authorization: Bearer …`).

- **Live Client API:**  — <https://m64a10-bechedaw-client.vercel.app>
- **Live Server API:**  — <https://m64a10-bechedaw-server.vercel.app/api/v1>
- **Client repo:**  — <https://github.com/arfanur04/m64a10-bechedaw-client>
- **Server repo:**  — <https://github.com/arfanur04/m64a10-bechedaw-server>

## Features

- **Public:** home (featured listings, popular categories, how it works, testimonials, seller CTA), listings with URL-synced search/filter/sort/pagination, listing details with wishlist and seller reviews, categories, about/contact/terms, 404 and unauthorized pages.
- **Auth:** email + password (6+ chars with upper- and lowercase, checked on client _and_ server), optional Google login (shown only when configured), Buy/Sell choice at registration — “Sell” calls the API onboarding endpoint and lands on the pending-seller status page. Profile photo is uploaded after signup via Better Auth (the API has no avatar file endpoint; a profile-image URL field syncs to `PATCH /users/me`). Passwords are hashed by Better Auth (stored on the `account` credential document, never plaintext).
- **Route protection:** dashboard layouts check the session on the server, so refreshing a private page never bounces a logged-in user to login. Wrong role → `/unauthorized`. Pending sellers see a status page.
- **Checkout:** sends only `listingId` + shipping address, redirects to the Stripe Checkout URL from the API; success/cancel pages read the live order status from the API. PDF receipts (`jspdf`) from `GET /orders/:id/receipt`.
- **Buyer dashboard:** overview (stats + charts), orders with cancel/deliver/refund-request, order detail with timeline and receipt, reviews (one per delivered order), become-seller application (incl. private NID upload), profile.
- **Seller dashboard (approved sellers):** overview analytics, listing CRUD (multipart images, new = pending), sales (mark shipped), purchases, profile.
- **Admin dashboard:** users (search/ban/role), seller applications (approve/reject), listings (approve/reject/feature/remove), category CRUD, orders + Stripe refunds, transactions, review moderation.
- **Everywhere:** skeleton / empty / error-with-retry states, HeroUI toasts, in-app notification bell, confirm dialogs for delete/cancel/ban/reject/refund, Recharts dashboards, subtle `motion` animations respecting reduced-motion, responsive tables that scroll sideways on mobile.
- **Bechedaw Assistant:** floating chat (`POST /assistant/chat`) with typing indicator and listing cards in replies.
- **Design:** ink `#1D2B53`, marigold `#F5B700`, teal `#0F7B6C`, red `#B93348`, background `#F4F6F3`; Bricolage Grotesque headings + Hind Siliguri body via `next/font`; punched price-tag shape as the signature element. Layouts follow the screens in `design/`.

## Test credentials

Register each account in the app first (Better Auth), then run `npm run seed` in the **server** repo — it sets roles by email (and creates demo categories/listings). Password is chosen at signup; suggested:

| Role   | Email                | Password     |
| ------ | -------------------- | ------------ |
| Admin  | `admin@bechedaw.com` | `Demo@1234`  |
| Seller | `seller@bechedaw.com`| `Demo@1234`  |
| Buyer  | `buyer@bechedaw.com` | `Demo@1234`  |

> If the seed created the user documents first, register with a fresh email and adjust `ADMIN_EMAIL`/seed emails, or delete the seeded docs before registering those addresses. Stripe test card: `4242 4242 4242 4242`.

## Packages

Runtime: `next` 16, `react` 19, `@heroui/react` + `@heroui/styles` 3, `better-auth` + `@better-auth/mongo-adapter`, `mongodb`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@hookform/resolvers`, `motion`, `recharts`, `lucide-react`, `jspdf`. Dev: `typescript` (strict), `eslint` + `eslint-config-next`, `tailwindcss` 4 + `@tailwindcss/postcss`.

## Setup

Requirements: Node ≥ 20.9, MongoDB Atlas (replica set) — **the same database** the API server uses (Better Auth’s `users` collection is read by the API on every request).

> ⚠️ Both apps read the database name from **`MONGODB_DB`** (value: `m64a10-bechedaw`) in their env files — the exact same value on client and server, since they share one database. Keep the URI’s database path the same too. Also do **not** set a custom `generateId` in Better Auth: the Mongo adapter’s default already stores real `ObjectId` `_id`s, which the API’s Mongoose lookups expect (a custom string generator stores string `_id`s and breaks them).

```bash
npm install
cp .env.example .env.local   # fill in real values; never commit .env.local
npm run dev                  # http://localhost:3000
```

Start the API server first (`npm run dev` in `../m64a10-bechedaw-server`, port 5000), optionally `npm run seed` there for demo data.

## Environment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | API base, e.g. `http://localhost:5000/api/v1` |
| `NEXT_PUBLIC_APP_URL` | This app’s public URL |
| `BETTER_AUTH_URL` | Better Auth base URL (must match `NEXT_PUBLIC_APP_URL`; the API server’s `BETTER_AUTH_URL`/`BETTER_AUTH_JWKS_URL` must point here) |
| `BETTER_AUTH_SECRET` | Long random secret (generate one; never reuse/commit a real value) |
| `MONGODB_URI` | Mongo connection string (include the `/m64a10-bechedaw` path) |
| `MONGODB_DB` | Database name — **`m64a10-bechedaw`** on both client and server |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional — Google button appears only when both are set |

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / run |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript strict check |

## Deployment (Vercel)

Deploy this repo as a Vercel project and set every variable from `.env.example` (production values). Then, on the **API server** project, set `CLIENT_URL` to this app’s deployed URL and `BETTER_AUTH_URL` + `BETTER_AUTH_JWKS_URL` (`<app-url>/api/auth/jwks`) to match, and register the production Stripe webhook (`https://<api-domain>/api/v1/payments/webhook`). All routes are server-rendered on demand where they need a session, so refreshing any route works on Vercel with no rewrites. Replace the “Live URL” placeholder above after the first deploy.

## Notes

- Newsletter subscribe and the contact form are UI-only (the API exposes no endpoints for them).
- “Message seller” from the design mock has no API endpoint, so the listing page links to the seller’s reviews instead of inventing one.
- Checkout is Stripe-only (the API has no SSLCommerz integration, despite one design mock mentioning it).
