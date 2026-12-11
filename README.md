# CouponCreek 🛍️

**Live site:** [couponcreek.com](https://couponcreek.com)

CouponCreek is a coupon & deal aggregator for the US fashion/apparel market, built with Next.js and Supabase. It surfaces verified promo codes, store sales and curated shopping guides for popular online stores, and monetizes through affiliate partnerships (CJ Affiliate, Rakuten Advertising).

This is a solo-built, production-deployed project — not a tutorial clone. It's live, indexed by Google and Bing, and actively maintained: the content is added and refreshed every day through the admin panel described below.

---

## Features

### For visitors

- **Store, category & brand pages** with dynamic filtering (by subcategory, gender, brand) and shareable URLs; filtered views are `noindex` and closed in `robots.txt`, so crawlers never fall into endless filter combinations
- **Shopping guides** — curated, evergreen picks ("Gifts for Her", "Winter Boots", "Watch Gifts for Him") that mix product links and store coupons, each with a short note on why the product is worth a look
- **Automated coupon lifecycle** — coupons can be scheduled ahead and go live on their start day by themselves; active and recently-expired coupons are separated in the UI for trust/SEO; expired coupons are purged after 60 days by a scheduled `pg_cron` job
- **Two-tier affiliate link resolution** — a coupon-level link takes priority when present, with automatic fallback to the store-level link, so every coupon always resolves to a working destination
- **Full SEO infrastructure**: per-page metadata, JSON-LD structured data (`Organization`, `BreadcrumbList`, `CollectionPage`, `FAQPage`), dynamic Open Graph images, an XML sitemap with accurate `lastmod` values, and IndexNow pings so Bing learns about new and changed pages the same day
- **Copy-to-clipboard UX** built around a readonly `<input>` + dedicated copy button, avoiding layout shift and working reliably across browsers
- **100% Lighthouse accessibility score** on reviewed pages
- **Multi-channel sharing** (Telegram, WhatsApp, Viber, Facebook, X, Pinterest) via a custom portal-based share popover, plus native Web Share on mobile

### Admin panel

The admin (auth-protected via Supabase Auth) is built to turn daily content work into a few clicks:

- **Paste an offer from Rakuten or CJ** — the coupon form fills itself from a pasted network card: store, discount label, code, link ID, start and end dates (with the networks' end-of-day rule applied)
- **Browser bookmarklet** — on any product page, one click reads the product (Shopify product JSON or schema.org `ld+json`), checks the currency, builds the affiliate deep link and opens either a ready "product on sale" coupon or a product link for guides
- **Amazon import** — searches Amazon products through the PartnerBoost API (via CJ), adds them as guide items or coupons, and re-checks price, coupon and stock every night
- **Guide editor** with drag-free ordering (move to position N) and a pre-publish checklist: hidden or expired items, missing photos, prices in comments, intro length, meta description
- **Scheduled coupons** — a start date keeps a coupon hidden from visitors until its day; "Start now" and "Expire now" act in one click
- **Checking without clicking our own links** — every coupon and product has a "Check ↗" link that opens the store's page directly (the destination is read from the deep link), so routine checks never add affiliate clicks
- **Lists that show the gaps** — filters for scheduled, expired, missing photo and missing category; a dashboard with coupons expiring soon, broken product links and draft guides; color-coded actions (check, verify, edit, copy, timing, delete)

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Server Components & Server Actions)
- **Language:** TypeScript (strict, no `any`)
- **Styling:** Tailwind CSS 4
- **Validation:** Zod 4 for forms and URL parameters
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, `pg_cron`)
- **Testing & tooling:** Vitest, ESLint, Prettier
- **Hosting:** Vercel (with Vercel Cron)
- **Analytics:** Google Analytics 4, Vercel Analytics, Vercel Speed Insights, Microsoft Clarity

## Architecture Highlights

A few decisions worth calling out for anyone reading the code:

- **The database enforces visibility, not just the UI.** Scheduled coupons are hidden by a *restrictive* Row Level Security policy for the anonymous role (`starts_at is null or starts_at <= today`), so a future offer can't leak even through the public database API. The page code filters the same way, so a signed-in admin browsing the site sees exactly what visitors see.
- **SEO-accurate sitemaps without manual upkeep.** Postgres triggers stamp `created_at` / `updated_at`; the sitemap reports a page as changed on its latest edit *or* the day one of its coupons went live. A daily cron sends the pages changed in the last 26 hours to IndexNow, and publishing a guide pings it at once (in `after()`, so saving is not slowed down).
- **Clean affiliate statistics.** Affiliate links are rendered as buttons that open the destination from script, so crawlers don't follow them; the `/api/go` redirect detects bots (`isbot`) and sends them to the store page without counting a click. Real clicks are recorded by a Postgres function and as GA4 events.
- **One source of truth for the look.** Buttons, action pills, status badges, page frames, admin tables and external images are shared components and style functions (`components/ui/button-styles.ts`, `AdminTableFrame`, `SitePage`, `ExternalImage`), so a design change is made in one place.
- **Pure functions where the risk is.** Parsing network offers, building deep links, reading product pages, ordering guide items and filtering lists live in small pure modules under `lib/`, covered by 110 Vitest tests. Server actions stay thin: check the admin, validate with Zod, write, revalidate.
- **Self-cleaning content.** A scheduled `pg_cron` job removes coupons more than 60 days past expiration, keeping the database — and the pages built from it — free of stale content without manual moderation.

## Getting Started

### Prerequisites

- Node.js 20.9 or later (required by Next.js 16)
- A [Supabase](https://supabase.com) project (free tier is enough for local development)

### Setup

```bash
git clone https://github.com/SviatoslavZv/coupon-stream-app.git
cd coupon-stream-app
npm install
```

Create a `.env.local` file in the project root with your own Supabase credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
CRON_SECRET=any_random_string_for_local_dev

# Optional: analytics and Search Console
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_CLARITY_ID=
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=

# Optional: IndexNow (production only) and the Amazon import
INDEXNOW_KEY=
PARTNERBOOST_API_URL=
PARTNERBOOST_PID=
PARTNERBOOST_CID=
```

Then run the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app. Database changes since November 2026 are kept as SQL migrations in `supabase/migrations`; the first tables (`stores`, `coupons`) predate them, so a fresh Supabase project needs those two created first.

### Checks

```bash
npm run check   # typecheck, lint, format check, tests and a production build
npm test        # tests only
```

## Project Structure

```
app/
  (site)/           # Public pages: stores, categories, brands, guides, legal
  admin/            # Admin panel pages
  api/              # Affiliate redirect (/api/go) and cron jobs
components/
  admin/            # Admin forms, tables, editors
  coupons/          # Coupon lists and filters for category and brand pages
  guides/           # Guide cards and images
  layout/           # Header, footer, search, page frames
  legal/            # Shared frame of the legal pages
  seo/              # JSON-LD structured data
  store/            # Store & coupon UI components
  ui/               # Shared primitives: buttons, pills, titles, images
lib/                # Data access (Supabase queries), server actions, parsers and utilities, with tests
  schemas/          # Zod schemas for forms and URL parameters
supabase/
  migrations/       # SQL migrations
types/              # Generated Supabase types
```

## Security

This repository is public by design, as part of the author's portfolio. No secrets, API keys, or credentials are or have ever been committed — all sensitive values are supplied via environment variables, and authentication relies entirely on Supabase's managed auth (no custom credential handling). Every admin server action checks the admin role before doing anything, and the data is protected by Row Level Security.

## Author

Built and maintained by [Sviatoslav Zvonyk](mailto:sviatoslav.frontend@gmail.com).
