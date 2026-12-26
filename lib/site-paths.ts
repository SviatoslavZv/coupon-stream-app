// lib/site-paths.ts
//
// Addresses of the public pages that are cached one by one, in one place:
// the cache rebuild (lib/revalidate.ts) must name exactly the pages the
// router serves.

export const storePath = (slug: string) => `/store/${slug.toLowerCase()}`;
export const categoryPath = (slug: string) => `/category/${slug.toLowerCase()}`;
export const brandPath = (slug: string) => `/brand/${slug.toLowerCase()}`;

/** Every guide page at once: there are few, and they show coupons of many stores */
export const GUIDE_PAGES_ROUTE = "/guides/[slug]";

/**
 * A page a change touched: a store, a category or a brand, by its slug.
 * public.roll_day() returns rows of this shape; the admin actions build them
 * from the coupons they save (lib/touched-pages.ts).
 */
export interface TouchedPage {
  kind: string;
  key: string;
}

/**
 * "Could not tell which pages": a read failed after the write already went
 * through. The rebuild then takes the whole site rather than leave a page stale.
 */
export const ALL_PAGES: TouchedPage = { kind: "all", key: "*" };

const PATH_OF: Record<string, (key: string) => string> = {
  store: storePath,
  category: categoryPath,
  brand: brandPath,
};

/** The page addresses of the touched pages, each once, sorted; unknown kinds and empty keys are skipped */
export function touchedPaths(touched: readonly TouchedPage[]): string[] {
  const paths = new Set<string>();
  for (const { kind, key } of touched) {
    const toPath = PATH_OF[kind];
    if (toPath && key) paths.add(toPath(key));
  }
  return [...paths].sort();
}

/** A coupon as the database returns it with its store and brand */
export interface CouponPlacement {
  category: string | null;
  stores: { slug: string } | null;
  brands: { slug: string } | null;
}

/** The pages a coupon appears on: its store, its category and its brand */
export function couponPlacementPages(coupon: CouponPlacement): TouchedPage[] {
  const pages: TouchedPage[] = [];
  if (coupon.stores) pages.push({ kind: "store", key: coupon.stores.slug });
  if (coupon.category) pages.push({ kind: "category", key: coupon.category });
  if (coupon.brands) pages.push({ kind: "brand", key: coupon.brands.slug });
  return pages;
}
