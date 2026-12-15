// lib/actions/guide-items.ts

"use server";

import { requireAdmin } from "@/lib/auth";
import { firstErrorMessage } from "@/lib/schemas/common";
import { appendGuideItem, revalidateGuidePages } from "@/lib/guide-items";
import { planMove } from "@/lib/guide-order";
import { findStoreByPage, buildDeepLink } from "@/lib/network-links";
import { fetchProductMeta } from "@/lib/product-meta";
import { parseProductUrls } from "@/lib/product-urls";
import { findOrCreateProductLink } from "@/lib/store-product-links";
import {
  AddGuideItemSchema,
  AddProductLinksSchema,
  MoveGuideItemSchema,
  UpdateGuideItemSchema,
  MoveGuideItemToSchema,
} from "@/lib/schemas/guide-items";
import { writeFailure } from "@/lib/write-check";
import type { FormState } from "@/types";

export async function addGuideItem(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = AddGuideItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }
  const { guideId, source, itemId, comment } = parsed.data;

  const error = await appendGuideItem(supabase, {
    guideId,
    source,
    itemId,
    comment,
  });
  if (error) {
    return { error };
  }

  await revalidateGuidePages(supabase, guideId);
  return { success: true };
}

export async function updateGuideItemComment(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = UpdateGuideItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { data, error } = await supabase
    .from("guide_items")
    .update({ comment: parsed.data.comment })
    .eq("id", parsed.data.id)
    .select("guide_id")
    .single();

  if (error) {
    return { error: "Could not save the comment. Please try again." };
  }

  await revalidateGuidePages(supabase, data.guide_id);
  return { success: true };
}

export async function moveGuideItem(formData: FormData) {
  const supabase = await requireAdmin();

  const parsed = MoveGuideItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return;
  }

  const { data: item } = await supabase
    .from("guide_items")
    .select("id, guide_id, sort_order")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!item) {
    return;
  }

  const isUp = parsed.data.direction === "up";
  const siblings = supabase
    .from("guide_items")
    .select("id, sort_order")
    .eq("guide_id", item.guide_id);

  const { data: neighbor } = await (
    isUp
      ? siblings
          .lt("sort_order", item.sort_order)
          .order("sort_order", { ascending: false })
      : siblings
          .gt("sort_order", item.sort_order)
          .order("sort_order", { ascending: true })
  )
    .limit(1)
    .maybeSingle();

  if (!neighbor) {
    return;
  }

  // The two items swap places: both writes must land, or the order is broken
  for (const [id, sortOrder] of [
    [item.id, neighbor.sort_order],
    [neighbor.id, item.sort_order],
  ] as const) {
    const failure = writeFailure(
      await supabase
        .from("guide_items")
        .update({ sort_order: sortOrder })
        .eq("id", id)
        .select("id"),
    );
    if (failure) {
      throw new Error(`Failed to move the guide item: ${failure}`);
    }
  }

  await revalidateGuidePages(supabase, item.guide_id);
}

/** Puts an item at position N (1 = first); the items in between shift by one. */
export async function moveGuideItemTo(formData: FormData) {
  const supabase = await requireAdmin();

  const parsed = MoveGuideItemToSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return;
  }

  const { data: item } = await supabase
    .from("guide_items")
    .select("guide_id")
    .eq("id", parsed.data.id)
    .maybeSingle();
  if (!item) {
    return;
  }

  const { data: siblings, error } = await supabase
    .from("guide_items")
    .select("id, sort_order")
    .eq("guide_id", item.guide_id);
  if (error) {
    throw new Error(`Failed to read the guide: ${error.message}`);
  }

  const moves = planMove(
    siblings.map((row) => ({ id: row.id, sortOrder: row.sort_order })),
    parsed.data.id,
    parsed.data.position,
  );
  for (const move of moves) {
    const failure = writeFailure(
      await supabase
        .from("guide_items")
        .update({ sort_order: move.sortOrder })
        .eq("id", move.id)
        .select("id"),
    );
    if (failure) {
      throw new Error(`Failed to move the guide item: ${failure}`);
    }
  }

  await revalidateGuidePages(supabase, item.guide_id);
}

export async function removeGuideItem(formData: FormData) {
  const supabase = await requireAdmin();

  const parsed = UpdateGuideItemSchema.pick({ id: true }).safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) {
    return;
  }

  const { data, error } = await supabase
    .from("guide_items")
    .delete()
    .eq("id", parsed.data.id)
    .select("guide_id")
    .single();

  if (error) {
    throw new Error(`Failed to remove guide item: ${error.message}`);
  }

  await revalidateGuidePages(supabase, data.guide_id);
}

/** One pasted address after reading: ready to add, or what went wrong */
export type ProductLinkPreview =
  | {
      ok: true;
      productUrl: string;
      storeId: string;
      storeName: string;
      title: string;
      imageUrl: string | null;
      /** The page could not be read: the title must be typed by hand */
      warning: string | null;
    }
  | { ok: false; productUrl: string; error: string };

export interface ReadProductLinksResult {
  previews: ProductLinkPreview[];
  skipped: string[];
  overLimit: number;
}

/**
 * Reads a pasted list of product pages: finds our store by the site,
 * checks a deep link can be built and reads the title and photo of each page.
 */
export async function readProductLinks(
  text: string,
): Promise<ReadProductLinksResult> {
  const supabase = await requireAdmin();
  const { urls, skipped, overLimit } = parseProductUrls(text);

  const { data: stores, error } = await supabase
    .from("stores")
    .select("id, name, website_url, affiliate_link")
    .not("website_url", "is", null);
  if (error) {
    throw new Error(`Failed to load stores: ${error.message}`);
  }
  const sites = stores.map((store) => ({
    ...store,
    websiteUrl: store.website_url,
  }));

  const previews = await Promise.all(
    urls.map(async (productUrl): Promise<ProductLinkPreview> => {
      const store = findStoreByPage(productUrl, sites);
      if (!store?.website_url) {
        return {
          ok: false,
          productUrl,
          error: "This site is not one of our stores.",
        };
      }
      const { affiliate_link, website_url } = store;
      const deepLink = buildDeepLink(affiliate_link, website_url, productUrl);
      if (!deepLink.ok) {
        return { ok: false, productUrl, error: deepLink.error };
      }

      // Only pages of this store's own site: the server never fetches other addresses
      const meta = await fetchProductMeta(
        productUrl,
        (url) => buildDeepLink(affiliate_link, website_url, url).ok,
      );
      return {
        ok: true,
        productUrl,
        storeId: store.id,
        storeName: store.name,
        title: meta.ok ? (meta.title ?? "") : "",
        imageUrl: meta.ok ? meta.imageUrl : null,
        warning: meta.ok ? null : meta.error,
      };
    }),
  );

  return { previews, skipped, overLimit };
}

export interface AddProductLinksState {
  error?: string;
  added?: number;
  /** "address: what went wrong" for products that were not added */
  failures?: string[];
}

/**
 * Adds the checked list to the guide, one product after another so they keep
 * the pasted order. A failed product does not stop the others.
 */
export async function addProductLinks(
  _prevState: AddProductLinksState | null,
  formData: FormData,
): Promise<AddProductLinksState> {
  const supabase = await requireAdmin();

  const parsed = AddProductLinksSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }
  const { guideId, position, items } = parsed.data;

  let added = 0;
  const failures: string[] = [];

  for (const item of items) {
    const link = await findOrCreateProductLink(supabase, {
      storeId: item.storeId,
      productUrl: item.productUrl,
      title: item.title,
      brand: null,
      imageUrl: item.imageUrl,
    });
    if (!link.ok) {
      failures.push(`${item.productUrl}: ${link.error}`);
      continue;
    }

    const guideError = await appendGuideItem(supabase, {
      guideId,
      source: "shop_link",
      itemId: link.id,
      comment: item.comment,
      // Each next product goes right below the previous one
      position: position === null ? null : position + added,
    });
    if (guideError) {
      failures.push(`${item.productUrl}: ${guideError}`);
      continue;
    }
    added += 1;
  }

  await revalidateGuidePages(supabase, guideId);
  return { added, failures };
}
