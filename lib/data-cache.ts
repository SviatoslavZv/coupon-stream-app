// lib/data-cache.ts
//
// The shared data cache, for reads that many pages share: the store, category
// and brand summaries, the brand list and the guide list. One cached result
// serves the home page, /stores, the sitemap and the search index, so
// rebuilding them asks Supabase once, not once per page.
//
// Reads of a single store, category, brand or guide are not cached here: only
// their own page uses them, and the page itself is cached (ISR). Caching the
// data as well would write everything twice.
//
// Results live until something drops their tag (lib/revalidate.ts): an admin
// save, the nightly day change, the network import. The lifetime below is only
// a safety net. When the project moves to Cache Components, this file is the
// one to change ("use cache" + cacheTag + cacheLife); callers stay the same.

import "server-only";
import { unstable_cache } from "next/cache";

/** A week, the same safety net as the pages (app/(site)/layout.tsx) */
export const DATA_CACHE_SECONDS = 604800;

export const CACHE_TAGS = {
  /** On every result: an admin save drops them all */
  site: "site",
  /** Store summaries: home, /stores, search index, sitemap */
  stores: "stores",
  /** Category and brand summaries: /categories, /brands, sitemap */
  offerSummaries: "offer-summaries",
  brands: "brands",
  guides: "guides",
  /** Which pages have editorial text, and since when: the sitemap */
  pageTexts: "page-texts",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Wraps a shared read in the data cache, keyed by its arguments.
 * The result carries the SITE tag plus the given ones; dropping a tag also
 * marks every cached page built from that result as stale.
 */
export function cachedShared<Args extends (string | number)[], Result>(
  keyPrefix: string,
  read: (...args: Args) => Promise<Result>,
  tags: readonly CacheTag[],
): (...args: Args) => Promise<Result> {
  return unstable_cache(read, [keyPrefix], {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.site, ...tags],
  });
}
