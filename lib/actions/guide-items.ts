// lib/actions/guide-items.ts

"use server";

import { revalidateGuides } from "@/lib/revalidate";
import type { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { firstErrorMessage } from "@/lib/schemas/common";
import { appendGuideItem } from "@/lib/guide-items";
import { findStoreByPage, buildDeepLink } from "@/lib/network-links";
import { fetchProductMeta } from "@/lib/product-meta";
import {
  mapWithConcurrency,
  parseProductUrls,
  PRODUCT_READ_CONCURRENCY,
} from "@/lib/product-urls";
import { findOrCreateProductLink } from "@/lib/store-product-links";
import {
  AddGuideItemSchema,
  AddProductLinksSchema,
  MoveGuideItemSchema,
  UpdateGuideItemSchema,
  MoveGuideItemToSchema,
} from "@/lib/schemas/guide-items";
import { shopLinkEditFromGuide } from "@/lib/constants/admin";
import type { FormState, MoveState } from "@/types";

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

  revalidateGuides();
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

  // .single() turns "no row changed" into an error
  const { error } = await supabase
    .from("guide_items")
    .update({ comment: parsed.data.comment })
    .eq("id", parsed.data.id)
    .select("guide_id")
    .single();

  if (error) {
    return { error: "Could not save the comment. Please try again." };
  }

  revalidateGuides();
  return { success: true };
}

/**
 * Moves an item one step (↑/↓) or to a position (1 = first). The database does the whole
 * move in one transaction (move_guide_item): one request, nothing half done, and a second
 * move waits until the first is finished. The step is counted from where the item really
 * is now, not from what an older page showed.
 */
export async function moveGuideItem(
  _prevState: MoveState | null,
  formData: FormData,
): Promise<MoveState> {
  const supabase = await requireAdmin();

  const raw = Object.fromEntries(formData);
  const parsed =
    "direction" in raw
      ? MoveGuideItemSchema.safeParse(raw)
      : MoveGuideItemToSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const move = parsed.data;
  const { data: position, error } = await supabase.rpc(
    "move_guide_item",
    "direction" in move
      ? { p_item_id: move.id, p_delta: move.direction === "up" ? -1 : 1 }
      : { p_item_id: move.id, p_position: move.position },
  );

  if (error) {
    return { error: "Could not move the item. Reload the page and try again." };
  }

  revalidateGuides();
  return { success: true, position };
}

export async function removeGuideItem(formData: FormData) {
  const supabase = await requireAdmin();

  const parsed = UpdateGuideItemSchema.pick({ id: true }).safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) {
    return;
  }

  // .single() turns "no row deleted" into an error
  const { error } = await supabase
    .from("guide_items")
    .delete()
    .eq("id", parsed.data.id)
    .select("guide_id")
    .single();

  if (error) {
    throw new Error(`Failed to remove guide item: ${error.message}`);
  }

  revalidateGuides();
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

  const previews = await mapWithConcurrency(
    urls,
    PRODUCT_READ_CONCURRENCY,
    async (productUrl): Promise<ProductLinkPreview> => {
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
    },
  );

  return { previews, skipped, overLimit };
}

/** A product that was already in the catalog under another title or photo */
export interface KeptProduct {
  productUrl: string;
  /** The title the catalog keeps, and every guide shows */
  savedTitle: string;
  /** Opens the product for editing and comes back to this guide */
  editHref: string;
}

export interface AddProductLinksState {
  error?: string;
  added?: number;
  /** "address: what went wrong" for products that were not added */
  failures?: string[];
  /** Added, but with the saved title and photo instead of what was typed */
  kept?: KeptProduct[];
}

/** The first problem of the list, with the number of the product it is about. */
function listErrorMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  const [field, index] = issue?.path ?? [];
  const message = firstErrorMessage(error);
  return field === "items" && typeof index === "number"
    ? `Product ${index + 1}: ${message}`
    : message;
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
    return { error: listErrorMessage(parsed.error) };
  }
  const { guideId, position, items } = parsed.data;

  let added = 0;
  const failures: string[] = [];
  const kept: KeptProduct[] = [];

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

    if (link.keptTitle !== null) {
      kept.push({
        productUrl: item.productUrl,
        savedTitle: link.keptTitle,
        editHref: shopLinkEditFromGuide(link.id, guideId),
      });
    }
  }

  revalidateGuides();
  return { added, failures, kept };
}
