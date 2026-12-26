// lib/actions/store-products.ts

"use server";

import { revalidateGuides } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { FormState } from "@/types";
import { appendGuideItem } from "@/lib/guide-items";
import { buildDeepLink } from "@/lib/network-links";
import {
  findOrCreateProductLink,
  loadStoreLinks,
} from "@/lib/store-product-links";
import { fetchProductMeta, type ProductMetaResult } from "@/lib/product-meta";
import { firstErrorMessage } from "@/lib/schemas/common";
import {
  StoreProductLookupSchema,
  StoreProductSchema,
} from "@/lib/schemas/store-products";
import { ADMIN_ROUTES, withNotice } from "@/lib/constants/admin";

/** Reads the title and image from a product page of the chosen store. */
export async function fetchStoreProductDetails(
  storeId: string,
  productUrl: string,
): Promise<ProductMetaResult> {
  const supabase = await requireAdmin();

  const parsed = StoreProductLookupSchema.safeParse({ storeId, productUrl });
  if (!parsed.success) {
    return { ok: false, error: firstErrorMessage(parsed.error) };
  }

  const loaded = await loadStoreLinks(supabase, parsed.data.storeId);
  if (!loaded.ok) {
    return loaded;
  }

  // Only pages of this store's own site: the server never fetches other addresses
  const { affiliate_link, website_url } = loaded.store;
  const check = buildDeepLink(
    affiliate_link,
    website_url,
    parsed.data.productUrl,
  );
  if (!check.ok) {
    return check;
  }

  return fetchProductMeta(
    parsed.data.productUrl,
    (url) => buildDeepLink(affiliate_link, website_url, url).ok,
  );
}

export async function addStoreProduct(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = StoreProductSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }
  const input = parsed.data;

  const link = await findOrCreateProductLink(supabase, {
    storeId: input.storeId,
    productUrl: input.productUrl,
    title: input.title,
    brand: input.brand,
    imageUrl: input.imageUrl,
  });
  if (!link.ok) {
    return { error: link.error };
  }
  // Already in the catalog with another title or photo: the saved card stays, say so
  const notice = link.keptTitle === null ? "added" : "addedKept";

  if (input.guideId) {
    const guideError = await appendGuideItem(supabase, {
      guideId: input.guideId,
      source: "shop_link",
      itemId: link.id,
      comment: input.comment ?? "",
    });
    if (guideError) {
      return { error: guideError };
    }
    revalidateGuides();
    redirect(withNotice(ADMIN_ROUTES.guideEdit(input.guideId), notice));
  }

  revalidateGuides();
  redirect(withNotice(ADMIN_ROUTES.shopLinks, notice));
}
