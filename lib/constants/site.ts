// lib/constants/site.ts

import { readSiteUrlEnv } from "@/lib/env";

export const SITE_NAME = "CouponCreek";

export const SITE_TITLE = `${SITE_NAME} — Promo Codes & Deals for Top Fashion Stores`;

export const SITE_DESCRIPTION =
  "Hand-picked promo codes, sales and shopping guides for top fashion, shoe and apparel stores.";

const PRODUCTION_URL = "https://www.couponcreek.com";

/** The site address without a trailing slash. Set NEXT_PUBLIC_SITE_URL to http://localhost:3000 for local work. */
export const SITE_URL = (readSiteUrlEnv() ?? PRODUCTION_URL).replace(
  /\/+$/,
  "",
);

/** The public contact address: footer and legal pages. */
export const CONTACT_EMAIL = "couponcreek@gmail.com";

/** When the legal pages (privacy, terms, cookies, disclaimer) last changed. Year and month, as the pages show it. */
export const LEGAL_PAGES_UPDATED = "2026-07";
