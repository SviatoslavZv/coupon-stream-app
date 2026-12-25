// lib/stores.ts

import { getPublicClient } from "@/lib/supabase/public";
import { mapStoreSummary } from "@/lib/store-summary";
import { CACHE_TAGS, cachedDaily } from "@/lib/data-cache";
import type { Store } from "@/types";

/**
 * Every store with its live-offer count and best offer. One small row per store
 * (supabase/migrations/20261225100000_offer_summaries.sql), not every coupon.
 */
export const getStores = cachedDaily(
  "store-summaries",
  async (): Promise<Store[]> => {
    const { data, error } = await getPublicClient().rpc("store_summaries");

    if (error) {
      throw new Error(`Failed to fetch stores: ${error.message}`);
    }
    return data.map(mapStoreSummary);
  },
  () => [CACHE_TAGS.stores],
);

/** The stores with the most live offers: the database sorts and sends only these */
export const getTopStores = cachedDaily(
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
  () => [CACHE_TAGS.stores],
);
