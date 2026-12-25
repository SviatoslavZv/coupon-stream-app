// lib/stores.ts

import { getPublicClient } from "@/lib/supabase/public";
import { mapStoreSummary } from "@/lib/store-summary";
import type { Store } from "@/types";

/**
 * Every store with its live-offer count and best offer. One small row per store
 * (supabase/migrations/20261225100000_offer_summaries.sql), not every coupon.
 */
export async function getStores(): Promise<Store[]> {
  const { data, error } = await getPublicClient().rpc("store_summaries");

  if (error) {
    throw new Error(`Failed to fetch stores: ${error.message}`);
  }
  return data.map(mapStoreSummary);
}

/** The stores with the most live offers: the database sorts and sends only these */
export async function getTopStores(limit: number): Promise<Store[]> {
  const { data, error } = await getPublicClient()
    .rpc("store_summaries")
    .order("offer_count", { ascending: false })
    .order("name")
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch top stores: ${error.message}`);
  }
  return data.map(mapStoreSummary);
}
