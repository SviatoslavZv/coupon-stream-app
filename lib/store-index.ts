// lib/store-index.ts
//
// The list the header search looks through. It is a file of its own
// (/api/store-index), loaded by the browser only when someone starts a search,
// instead of being written into every page: at thousands of stores that list
// would add hundreds of KB to each page.

import type { Store } from "@/types";

/** One store as the search shows it */
export type StoreIndexEntry = Pick<
  Store,
  "slug" | "name" | "logoUrl" | "offerCount"
>;

/** Where the browser loads the index from */
export const STORE_INDEX_PATH = "/api/store-index";

/** How many matches the dropdown shows */
export const SEARCH_RESULT_LIMIT = 8;
/** How many stores the mobile search offers before anything is typed */
export const POPULAR_STORE_LIMIT = 5;

export function toStoreIndex(stores: readonly Store[]): StoreIndexEntry[] {
  return stores.map(({ slug, name, logoUrl, offerCount }) => ({
    slug,
    name,
    logoUrl,
    offerCount,
  }));
}

/** Stores whose name contains the query, any case; names that start with it first */
export function searchStores(
  index: readonly StoreIndexEntry[],
  query: string,
  limit: number = SEARCH_RESULT_LIMIT,
): StoreIndexEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  return index
    .map((store) => ({ store, at: store.name.toLowerCase().indexOf(needle) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => Number(a.at !== 0) - Number(b.at !== 0))
    .slice(0, limit)
    .map(({ store }) => store);
}

/** The stores with the most offers, for the empty mobile search */
export function popularStores(
  index: readonly StoreIndexEntry[],
  limit: number = POPULAR_STORE_LIMIT,
): StoreIndexEntry[] {
  return [...index].sort((a, b) => b.offerCount - a.offerCount).slice(0, limit);
}

/** Checks what came over the network before the search trusts it */
export function readStoreIndex(json: unknown): StoreIndexEntry[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { slug, name, logoUrl, offerCount } = item as Record<string, unknown>;
    return typeof slug === "string" &&
      typeof name === "string" &&
      typeof logoUrl === "string" &&
      typeof offerCount === "number"
      ? [{ slug, name, logoUrl, offerCount }]
      : [];
  });
}
