// lib/data-cache.ts
//
// The shared data cache for public pages. Results of database reads are kept
// in Vercel's cache (unstable_cache), shared by every page and function, so
// rebuilding the home page, /stores, the sitemap and the search index asks
// Supabase once, not once per page.
//
// Tags say what a result is made of. An admin save drops everything (SITE);
// the network import (C4) will drop only what it changed (a store, a category,
// a brand, plus the summaries).

import "server-only";
import { unstable_cache } from "next/cache";
import { todayUtc } from "@/lib/utils";

/** How long a cached result lives without any save: the same hour as the pages */
export const DATA_CACHE_SECONDS = 3600;

export const CACHE_TAGS = {
  /** On every result: an admin save drops them all */
  site: "site",
  /** Store summaries: home, /stores, search index, sitemap */
  stores: "stores",
  /** Category and brand summaries: /categories, /brands, sitemap */
  offerSummaries: "offer-summaries",
  brands: "brands",
  guides: "guides",
} as const;

export const storeTag = (slug: string) => `store:${slug.toLowerCase()}`;
export const categoryTag = (slug: string) => `category:${slug.toLowerCase()}`;
export const brandTag = (label: string) => `brand:${label}`;
export const guideTag = (slug: string) => `guide:${slug.toLowerCase()}`;

/**
 * Wraps a read in the shared cache, keyed by its arguments and by today's UTC
 * date: coupons start and expire by that date, so a result never outlives
 * its day — after midnight UTC the next request reads fresh data.
 *
 * tagsFor gets the same arguments, so a result can carry the tag of the very
 * store or category it is about.
 */
export function cachedDaily<Args extends (string | number)[], Result>(
  keyPrefix: string,
  read: (...args: Args) => Promise<Result>,
  tagsFor: (...args: Args) => string[],
): (...args: Args) => Promise<Result> {
  return (...args: Args) =>
    unstable_cache(
      // The date is part of the key only; the read itself works out "today"
      (_day: string, ...readArgs: Args) => read(...readArgs),
      [keyPrefix],
      {
        revalidate: DATA_CACHE_SECONDS,
        tags: [CACHE_TAGS.site, ...tagsFor(...args)],
      },
    )(todayUtc(), ...args);
}
