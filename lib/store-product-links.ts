// lib/store-product-links.ts

import "server-only";
import type { TypedSupabaseClient } from "@/lib/supabase/types";
import type { Tables } from "@/types/supabase";
import { UNIQUE_VIOLATION } from "@/lib/guide-items";
import { buildDeepLink } from "@/lib/network-links";
import { differsFromSaved } from "@/lib/catalog-match";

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

export type ProductLinkResult =
  | {
      ok: true;
      id: string;
      /**
       * Set when the page was already in the catalog with another title or photo:
       * the saved card was kept, and this is its title, to tell the admin.
       */
      keptTitle: string | null;
    }
  | { ok: false; error: string };

/**
 * The catalog link for a product page of one of our stores: builds the deep link
 * and reuses the existing shop link when the same page is already in the catalog.
 * A reused link keeps its saved title and photo (other guides show them too);
 * keptTitle says when what was typed this time was different.
 */
export async function findOrCreateProductLink(
  supabase: TypedSupabaseClient,
  product: StoreProduct,
): Promise<ProductLinkResult> {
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
    .select("id, title, image_url")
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
    const isDifferent = differsFromSaved(
      { title: existing.title, imageUrl: existing.image_url },
      { title: product.title, imageUrl: product.imageUrl },
    );
    return {
      ok: true,
      id: existing.id,
      keptTitle: isDifferent ? existing.title : null,
    };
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
  return { ok: true, id: created.id, keptTitle: null };
}
