// lib/revalidate.ts
//
// Rebuilding cached public pages after a change, in one place. Pages live in
// the cache for a week (app/(site)/layout.tsx) and are rebuilt only when told
// to: by an admin save, by the nightly day change, by the network import.
// Each rebuilds only the pages it touched: with thousands of store pages,
// dropping the whole site on every save would rebuild them all again as bots
// crawl, and use up Vercel's ISR write limit.
// expire 0: the next visitor gets the new version, nobody sees the old one.

import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/data-cache";
import { STORE_INDEX_PATH } from "@/lib/store-index";
import {
  ALL_PAGES,
  GUIDE_PAGES_ROUTE,
  touchedPaths,
  type TouchedPage,
} from "@/lib/site-paths";

const NOW = { expire: 0 } as const;

/** Single pages: a store, a category, a brand (paths from lib/site-paths.ts) */
export function revalidatePages(paths: readonly string[]): void {
  for (const path of paths) {
    revalidatePath(path);
  }
}

/**
 * The pages built from offer counts: home, /stores, /categories, /brands
 * (their shared data carries these tags), plus two routes outside the page
 * layouts that read the same data.
 */
export function revalidateSummaries(): void {
  revalidateTag(CACHE_TAGS.stores, NOW);
  revalidateTag(CACHE_TAGS.offerSummaries, NOW);
  revalidatePath("/sitemap.xml");
  revalidatePath(STORE_INDEX_PATH);
}

/** Every guide page and the guide list: guides show coupons and product links of many stores */
export function revalidateGuides(): void {
  revalidateTag(CACHE_TAGS.guides, NOW);
  revalidatePath(GUIDE_PAGES_ROUTE, "page");
}

/**
 * After coupons or a store change: their store, category and brand pages,
 * the summaries built from offer counts, and the guides that may show them.
 * Admin saves and the network import both end here.
 */
export function revalidateOfferPages(touched: readonly TouchedPage[]): void {
  if (touched.some((page) => page.kind === ALL_PAGES.kind)) {
    revalidateEverything();
    return;
  }
  revalidatePages(touchedPaths(touched));
  revalidateSummaries();
  revalidateGuides();
}

/** After an admin saves a page's editorial text: that page and the sitemap */
export function revalidatePageText(path: string): void {
  revalidateTag(CACHE_TAGS.pageTexts, NOW);
  revalidatePath(path);
  revalidatePath("/sitemap.xml");
}

/** The brand list behind the admin forms: a new brand shows nowhere public until a coupon uses it */
export function revalidateBrandList(): void {
  revalidateTag(CACHE_TAGS.brands, NOW);
}

/** The whole site: every page, every shared result, the routes outside the layouts */
export function revalidateEverything(): void {
  revalidateTag(CACHE_TAGS.site, NOW);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath(STORE_INDEX_PATH);
}
