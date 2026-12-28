// lib/stores.ts

import { getPublicClient } from "@/lib/supabase/public";
import { mapStoreSummary } from "@/lib/store-summary";
import { CACHE_TAGS, cachedShared } from "@/lib/data-cache";
import { getCouponsByCategory } from "@/lib/coupons";
import { mainCategory, pickSimilarStores } from "@/lib/similar-stores";
import type { Store } from "@/types";

/**
 * Every store with its live-offer count and best offer. One small row per store
 * (supabase/migrations/20261225100000_offer_summaries.sql), not every coupon.
 */
export const getStores = cachedShared(
  "store-summaries",
  async (): Promise<Store[]> => {
    const { data, error } = await getPublicClient().rpc("store_summaries");

    if (error) {
      throw new Error(`Failed to fetch stores: ${error.message}`);
    }
    return data.map(mapStoreSummary);
  },
  [CACHE_TAGS.stores],
);

/** The stores with the most live offers: the database sorts and sends only these */
export const getTopStores = cachedShared(
  "top-stores",
  async (limit: number): Promise<Store[]> => {
    const { data, error } = await getPublicClient()
      .rpc("store_summaries")
      .order("offer_count", { ascending: false })
      .order("name")
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch top stores: ${error.message}`);
    }
    return data.map(mapStoreSummary);
  },
  [CACHE_TAGS.stores],
);

/**
 * For a store page with no live offers: similar stores that have offers now
 * (lib/similar-stores.ts). Asked only for such a page, so it costs nothing on
 * the usual one; the store list and the category come from the shared cache.
 */
export async function getSimilarStores(slug: string): Promise<Store[]> {
  const { data, error } = await getPublicClient()
    .from("stores")
    .select("coupons(category)")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();

  if (error) {
    // A missing row of tiles must never break the store page
    console.error(`Failed to fetch store categories: ${error.message}`);
  }

  const category = mainCategory(
    data?.coupons.map((coupon) => coupon.category) ?? [],
  );
  const [allStores, showcase] = await Promise.all([
    getStores(),
    category ? getCouponsByCategory(category) : null,
  ]);

  return pickSimilarStores(
    showcase?.stores.map((store) => store.slug) ?? [],
    allStores,
    slug.toLowerCase(),
  );
}
