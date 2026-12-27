// lib/showcase.ts
//
// Category and brand pages as the market leaders build them (CouponCabin,
// Coupons.com, Rakuten): a showcase of stores, one card per store with its
// best offer, and a row of the stores with the most offers. The details live
// on the store page the card leads to. With thousands of stores the page
// stays small: only the best stores and a few offers of each reach it.

/** How big a category or brand page gets, whatever the catalog size */
export const SHOWCASE_LIMITS = {
  /** Stores on the page, in the order of their best offer */
  stores: 60,
  /** Offers kept per store: enough for the filters to find one, no more */
  perStore: 4,
  /** Store cards shown before "Show more" */
  firstShown: 24,
  /** Logos in the "Top stores" row */
  topStores: 12,
} as const;

/** What the showcase needs to know about a coupon's store */
export interface ShowcaseItem {
  storeSlug: string;
  storeName: string;
  storeLogoUrl: string | null;
}

/** A store in the "Top stores" row and on the cards */
export interface ShowcaseStore {
  slug: string;
  name: string;
  logoUrl: string | null;
  /** All its live offers on this page's subject, not only the kept ones */
  offerCount: number;
}

export interface Showcase<T> {
  /** At most `perStore` offers of each of the first `stores` stores, best first */
  coupons: T[];
  /** Every store with an offer here, most offers first */
  stores: ShowcaseStore[];
  /** All live offers, before the limits */
  offerCount: number;
}

/**
 * Builds the showcase from live coupons ranked best first. Stores come in the
 * order of their best offer, so the store with the best deal leads.
 */
export function buildShowcase<T extends ShowcaseItem>(
  ranked: readonly T[],
  limits: { stores: number; perStore: number } = SHOWCASE_LIMITS,
): Showcase<T> {
  const stores = new Map<string, ShowcaseStore>();
  // Stores are numbered in the order they first appear: by their best offer
  const storeRank = new Map<string, number>();
  const keptPerStore = new Map<string, number>();
  const kept: T[] = [];

  for (const coupon of ranked) {
    const store = stores.get(coupon.storeSlug);
    if (store) {
      store.offerCount += 1;
    } else {
      storeRank.set(coupon.storeSlug, stores.size);
      stores.set(coupon.storeSlug, {
        slug: coupon.storeSlug,
        name: coupon.storeName,
        logoUrl: coupon.storeLogoUrl,
        offerCount: 1,
      });
    }

    const already = keptPerStore.get(coupon.storeSlug) ?? 0;
    if (
      (storeRank.get(coupon.storeSlug) ?? Infinity) < limits.stores &&
      already < limits.perStore
    ) {
      kept.push(coupon);
      keptPerStore.set(coupon.storeSlug, already + 1);
    }
  }

  return {
    coupons: kept,
    stores: [...stores.values()].sort(
      (a, b) => b.offerCount - a.offerCount || a.name.localeCompare(b.name),
    ),
    offerCount: ranked.length,
  };
}

/** The first coupon of each store, in the given order: one card per store */
export function bestPerStore<T extends { storeSlug: string }>(
  coupons: readonly T[],
): T[] {
  const seen = new Set<string>();
  return coupons.filter((coupon) => {
    if (seen.has(coupon.storeSlug)) return false;
    seen.add(coupon.storeSlug);
    return true;
  });
}
