// lib/store-summary.ts
//
// A store_summaries() row (supabase/migrations/20261225100000_offer_summaries.sql)
// as the site shows it: a store card with its offer count and best offer.

import { bestDiscountLabel } from "@/lib/discount-rank";
import type { Store } from "@/types";
import type { Database } from "@/types/supabase";

/** One row of store_summaries(): the database has already counted the live offers */
export type StoreSummaryRow =
  Database["public"]["Functions"]["store_summaries"]["Returns"][number];

/** What a store card shows when the store has no live offer */
export const NO_OFFERS_LABEL = "No offers yet";

export function mapStoreSummary(row: StoreSummaryRow): Store {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    logoUrl: row.logo_url,
    offerCount: row.offer_count,
    bestOffer: bestDiscountLabel(row.live_labels) ?? NO_OFFERS_LABEL,
    // null only for a store with no dates at all
    lastModified: row.last_modified ?? undefined,
  };
}
