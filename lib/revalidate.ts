// lib/revalidate.ts
//
// Rebuilding cached public pages after a change, in one place. Pages live in
// the cache for a week (app/(site)/layout.tsx) and are rebuilt only when told
// to: by an admin save, by the nightly day change, by the network import.
// expire 0: the next visitor gets the new version, nobody sees the old one.

import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/data-cache";
import { STORE_INDEX_PATH } from "@/lib/store-index";
import { GUIDE_PAGES_ROUTE } from "@/lib/site-paths";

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

/** The whole site: every page, every shared result, the routes outside the layouts */
export function revalidateEverything(): void {
  revalidateTag(CACHE_TAGS.site, NOW);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath(STORE_INDEX_PATH);
}
