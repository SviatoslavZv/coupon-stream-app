// lib/touched-pages.ts
//
// Which public pages an admin write touches, read from the database. An admin
// action asks before the write (where a coupon or store was) and after it
// (where it is now), so a coupon moved to another store or category rebuilds
// both the old and the new pages. A failed read never fails the action (the
// write may already be done): it reports ALL_PAGES and the whole site is rebuilt.

import "server-only";
import {
  ALL_PAGES,
  couponPlacementPages,
  type TouchedPage,
} from "@/lib/site-paths";
import type { TypedSupabaseClient } from "@/lib/supabase/types";

const PLACEMENT = "category, stores(slug), brands(slug)" as const;

/** The store, category and brand pages of the given coupons */
export async function couponPages(
  supabase: TypedSupabaseClient,
  couponIds: readonly string[],
): Promise<TouchedPage[]> {
  if (couponIds.length === 0) return [];

  const { data, error } = await supabase
    .from("coupons")
    .select(PLACEMENT)
    .in("id", [...couponIds]);

  if (error) {
    console.error(`Failed to read coupon pages: ${error.message}`);
    return [ALL_PAGES];
  }
  return data.flatMap(couponPlacementPages);
}

/**
 * A store's page and every category and brand page that shows one of its
 * coupons (they print the store's name). Empty when the store does not exist.
 */
export async function storePages(
  supabase: TypedSupabaseClient,
  storeId: string,
): Promise<TouchedPage[]> {
  const { data, error } = await supabase
    .from("stores")
    .select("slug, coupons(category, brands(slug))")
    .eq("id", storeId)
    .maybeSingle();

  if (error) {
    console.error(`Failed to read store pages: ${error.message}`);
    return [ALL_PAGES];
  }
  if (!data) return [];

  const store = { slug: data.slug };
  return [
    { kind: "store", key: data.slug },
    ...data.coupons.flatMap((coupon) =>
      couponPlacementPages({ ...coupon, stores: store }),
    ),
  ];
}
