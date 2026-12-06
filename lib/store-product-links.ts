// lib/store-product-links.ts

import "server-only";
import type { TypedSupabaseClient } from "@/lib/supabase/types";
import type { Tables } from "@/types/supabase";
import { UNIQUE_VIOLATION } from "@/lib/guide-items";
import { buildDeepLink } from "@/lib/network-links";

/** Exactly the columns loadStoreLinks selects; the type follows the select text. */
type StoreLinkRow = Pick<Tables<"stores">, "affiliate_link" | "website_url">;

type StoreLinksResult =
  { ok: true; store: StoreLinkRow } | { ok: false; error: string };

export async function loadStoreLinks(
  supabase: TypedSupabaseClient,
  storeId: string,
): Promise<StoreLinksResult> {
  const { data, error } = await supabase
    .from("stores")
    .select("affiliate_link, website_url")
    .eq("id", storeId)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Could not load the store. Please try again." };
  }
  if (!data) {
    return { ok: false, error: "Store not found." };
  }
  return { ok: true, store: data };
}

export interface StoreProduct {
  storeId: string;
  productUrl: string;
  title: string;
  brand: string | null;
  imageUrl: string | null;
}

/**
 * The catalog link for a product page of one of our stores: builds the deep link
 * and reuses the existing shop link when the same page is already in the catalog.
 */
export async function findOrCreateProductLink(
  supabase: TypedSupabaseClient,
  product: StoreProduct,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const loaded = await loadStoreLinks(supabase, product.storeId);
  if (!loaded.ok) {
    return loaded;
  }

  const { affiliate_link, website_url } = loaded.store;
  const deepLink = buildDeepLink(
    affiliate_link,
    website_url,
    product.productUrl,
  );
  if (!deepLink.ok) {
    return deepLink;
  }

  // Same page of the same store gives the same deep link: reuse it
  const { data: existing, error: lookupError } = await supabase
    .from("shop_links")
    .select("id")
    .eq("store_id", product.storeId)
    .eq("url", deepLink.url)
    .maybeSingle();

  if (lookupError) {
    return {
      ok: false,
      error: "Could not check the catalog. Please try again.",
    };
  }
  if (existing) {
    return { ok: true, id: existing.id };
  }

  const { data: created, error: insertError } = await supabase
    .from("shop_links")
    .insert({
      store_id: product.storeId,
      kind: "product",
      title: product.title,
      url: deepLink.url,
      brand: product.brand,
      asin: null,
      image_url: product.imageUrl,
      network_link_id: null,
      last_checked_at: new Date().toISOString(),
      check_status: "ok",
      is_active: true,
    })
    .select("id")
    .single();

  if (insertError) {
    return {
      ok: false,
      error:
        insertError.code === UNIQUE_VIOLATION
          ? "This product is already in the catalog."
          : "Could not save the product. Please try again.",
    };
  }
  return { ok: true, id: created.id };
}
