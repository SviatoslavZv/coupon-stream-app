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

/**
 * The public contact address: Contact page, footer and legal pages. An address
 * on our own domain (forwarded by the registrar, Spaceship) also proves to
 * affiliate networks that the site is ours.
 */
export const CONTACT_EMAIL = "hello@couponcreek.com";

/** For stores, brands and affiliate networks: Contact page and network applications */
export const PARTNERS_EMAIL = "partners@couponcreek.com";

/**
 * Our profiles on other sites, for the About page and the Organization markup
 * (schema.org sameAs): they help search engines and networks tie the site to us.
 */
export const SOCIAL_PROFILES: readonly { name: string; url: string }[] = [
  { name: "Pinterest", url: "https://www.pinterest.com/couponcreek/" },
];

/**
 * When each legal page last changed: the "Last updated" line and the sitemap
 * date. A full date is shown as "December 28, 2026", a month as "July 2026".
 * Change the date together with the page's text.
 */
export const LEGAL_PAGES_UPDATED = {
  "/privacy-policy": "2026-12-30",
  "/cookie-policy": "2026-12-30",
  "/terms-of-use": "2026-07",
  "/disclaimer": "2026-07",
} as const;

export type LegalPath = keyof typeof LEGAL_PAGES_UPDATED;
