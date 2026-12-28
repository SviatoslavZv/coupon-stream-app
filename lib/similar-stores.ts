// lib/similar-stores.ts
//
// A store page with no live offers is not left empty: like RetailMeNot and
// CouponFollow, it points to similar stores that have offers now. Similar
// means the store's own main category (the one most of its coupons, live or
// expired, belong to); when that gives too few, the stores with the most
// offers fill the row. Pure functions: the data comes from lib/stores.ts.

import type { Store } from "@/types";

/** How many similar stores an empty store page shows: two rows of three */
export const SIMILAR_STORES_LIMIT = 6;

/** The category most of the store's coupons belong to; null when none has one */
export function mainCategory(
  categories: readonly (string | null)[],
): string | null {
  const counts = new Map<string, number>();
  for (const category of categories) {
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [category, count] of counts) {
    if (count > bestCount) {
      best = category;
      bestCount = count;
    }
  }
  return best;
}

/**
 * Stores with live offers, the same category first (in the order given: most
 * offers first), then the busiest of the rest. Never the store itself.
 */
export function pickSimilarStores(
  sameCategorySlugs: readonly string[],
  allStores: readonly Store[],
  selfSlug: string,
  limit: number = SIMILAR_STORES_LIMIT,
): Store[] {
  const live = allStores.filter(
    (store) => store.offerCount > 0 && store.slug !== selfSlug,
  );
  const bySlug = new Map(live.map((store) => [store.slug, store]));

  const picked: Store[] = [];
  const seen = new Set<string>();
  const add = (store: Store | undefined) => {
    if (!store || seen.has(store.slug) || picked.length >= limit) return;
    seen.add(store.slug);
    picked.push(store);
  };

  for (const slug of sameCategorySlugs) add(bySlug.get(slug));
  const busiest = [...live].sort(
    (a, b) => b.offerCount - a.offerCount || a.name.localeCompare(b.name),
  );
  for (const store of busiest) add(store);

  return picked;
}
