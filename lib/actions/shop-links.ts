// lib/actions/shop-links.ts

"use server";

import { revalidateGuides } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { readFormId } from "@/lib/admin-actions";
import { firstErrorMessage } from "@/lib/schemas/common";
import { ShopLinkSchema, type ShopLinkInput } from "@/lib/schemas/shop-links";
import { extractAmazonAsin, extractNetworkLinkId } from "@/lib/network-links";
import {
  ADMIN_ROUTES,
  RETURN_TO_PARAM,
  safeShopLinkReturnTo,
  withNotice,
} from "@/lib/constants/admin";
import { writeFailure } from "@/lib/write-check";
import type { FormState } from "@/types";

const UNIQUE_VIOLATION = "23505";

function toRow(input: ShopLinkInput) {
  return {
    store_id: input.storeId,
    kind: input.kind,
    title: input.title,
    url: input.url,
    brand: input.brand,
    asin: input.asin ?? extractAmazonAsin(input.url),
    image_url: input.imageUrl,
    network_link_id: input.networkLinkId ?? extractNetworkLinkId(input.url),
    commission_rate: input.commissionRate,
    is_active: input.isActive,
  };
}

function saveErrorMessage(code: string | undefined): string {
  if (code === UNIQUE_VIOLATION) {
    return "This network link ID is already used for this store.";
  }
  return "Could not save the link. Please check the fields and try again.";
}

export async function createShopLink(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = ShopLinkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { error } = await supabase
    .from("shop_links")
    .insert(toRow(parsed.data));
  if (error) {
    return { error: saveErrorMessage(error.code) };
  }

  revalidateGuides();
  redirect(withNotice(ADMIN_ROUTES.shopLinks, "created"));
}

export async function updateShopLink(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const id = readFormId(formData);
  if (id === null) {
    return { error: "Link not found." };
  }

  const parsed = ShopLinkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { data, error } = await supabase
    .from("shop_links")
    .update(toRow(parsed.data))
    .eq("id", id)
    .select("id");
  if (error) {
    return { error: saveErrorMessage(error.code) };
  }
  if (writeFailure({ data, error })) {
    return { error: "Link not found, or you have no permission to change it." };
  }

  revalidateGuides();
  // Back to the links list, or to the guide the admin came from
  const returnTo = safeShopLinkReturnTo(formData.get(RETURN_TO_PARAM));
  redirect(withNotice(returnTo, "saved"));
}

const FOREIGN_KEY_VIOLATION = "23503";

export async function deleteShopLink(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const id = readFormId(formData);
  if (id === null) {
    return { error: "Link not found." };
  }

  const { data, error } = await supabase
    .from("shop_links")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) {
    if (error.code === FOREIGN_KEY_VIOLATION) {
      return {
        error:
          "Used in a guide. Remove it from the guide first, or hide it instead.",
      };
    }
    return { error: "Could not delete the link. Please try again." };
  }
  if (writeFailure({ data, error })) {
    return { error: "Link not found, or you have no permission to delete it." };
  }

  revalidateGuides();
  return {};
}
