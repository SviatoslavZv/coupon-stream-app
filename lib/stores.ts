// lib/stores.ts

import { getPublicClient } from "@/lib/supabase/public";
import { bestDiscountLabel } from "@/lib/discount-rank";
import { couponChangedAt, isCouponLive, laterDate } from "@/lib/utils";
import type { Store } from "@/types";
import type { Tables } from "@/types/supabase";

/** One row of the getStores query: the store columns it selects plus its coupons. */
type StoreRow = Pick<
  Tables<"stores">,
  "id" | "slug" | "name" | "logo_url" | "created_at" | "updated_at"
> & {
  coupons: Pick<
    Tables<"coupons">,
    "discount_label" | "starts_at" | "expires_at" | "updated_at" | "created_at"
  >[];
};

function mapStoreFromDb(row: StoreRow): Store {
  // The store page changes when the store is edited, a coupon is edited or a coupon goes live
  const lastModified = row.coupons.reduce<string | undefined>(
    (latest, coupon) => laterDate(latest, couponChangedAt(coupon)),
    row.updated_at ?? row.created_at ?? undefined,
  );

  const liveCoupons = row.coupons.filter((c) =>
    isCouponLive(c.starts_at, c.expires_at),
  );

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    logoUrl: row.logo_url,
    offerCount: liveCoupons.length,
    bestOffer:
      bestDiscountLabel(liveCoupons.map((c) => c.discount_label)) ??
      "No offers yet",
    lastModified,
  };
}

export async function getStores(): Promise<Store[]> {
  const supabase = getPublicClient();

  const { data, error } = await supabase
    .from("stores")
    .select(
      "id, slug, name, logo_url, created_at, updated_at, coupons(discount_label, starts_at, expires_at, updated_at, created_at)",
    );
  if (error) {
    throw new Error(`Failed to fetch stores: ${error.message}`);
  }

  return data.map(mapStoreFromDb);
}

export async function getTopStores(limit: number): Promise<Store[]> {
  const stores = await getStores();

  return [...stores]
    .sort((a, b) => b.offerCount - a.offerCount)
    .slice(0, limit);
}
