// lib/actions/coupons.ts

"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  readFormId,
  requireFormId,
  revalidateAdmin,
} from "@/lib/admin-actions";
import { firstErrorMessage } from "@/lib/schemas/common";
import { isoDateInDays } from "@/lib/utils";
import { CouponSchema, type CouponInput } from "@/lib/schemas/coupons";
import {
  ADMIN_ROUTES,
  RETURN_TO_PARAM,
  safeAdminReturnTo,
  withNotice,
} from "@/lib/constants/admin";
import type { FormState } from "@/types";

function toRow(input: CouponInput) {
  return {
    store_id: input.storeId,
    type: input.type,
    discount_label: input.discountLabel,
    title: input.title,
    code: input.code,
    description: input.description,
    starts_at: input.startsAt,
    expires_at: input.expiresAt,
    category: input.category,
    subcategory: input.subcategory,
    gender: input.gender,
    brand: input.brand,
    affiliate_link: input.affiliateLink,
    image_url: input.imageUrl,
  };
}

export async function createCoupon(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const parsed = CouponSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { error } = await supabase.from("coupons").insert(toRow(parsed.data));
  if (error) {
    return {
      error:
        "Could not create the coupon. Please check the fields and try again.",
    };
  }

  revalidateAdmin();
  redirect(withNotice(ADMIN_ROUTES.coupons, "created"));
}

export async function updateCoupon(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const id = readFormId(formData);
  if (id === null) {
    return { error: "Coupon not found." };
  }

  const parsed = CouponSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { error } = await supabase
    .from("coupons")
    .update(toRow(parsed.data))
    .eq("id", id);
  if (error) {
    return {
      error: "Could not save changes. Please check the fields and try again.",
    };
  }

  revalidateAdmin();
  const returnTo = safeAdminReturnTo(
    formData.get(RETURN_TO_PARAM),
    ADMIN_ROUTES.coupons,
  );
  redirect(withNotice(returnTo, "saved"));
}

export async function deleteCoupon(formData: FormData): Promise<void> {
  const supabase = await requireAdmin();

  const id = requireFormId(formData, "Coupon");

  const { error } = await supabase.from("coupons").delete().eq("id", id);
  if (error) {
    throw new Error(`Failed to delete coupon: ${error.message}`);
  }

  revalidateAdmin();
  // Delete lives on the edit page, which no longer exists after this
  redirect(withNotice(ADMIN_ROUTES.coupons, "deleted"));
}

/**
 * Ends a coupon today instead of deleting it: it moves to "Recently expired"
 * on the store page and is removed by the 60-day cleanup, like any expired coupon.
 */
export async function expireCoupon(formData: FormData): Promise<void> {
  const supabase = await requireAdmin();

  const id = requireFormId(formData, "Coupon");

  const { error } = await supabase
    .from("coupons")
    .update({ expires_at: isoDateInDays(-1) })
    .eq("id", id);
  if (error) {
    throw new Error(`Failed to expire coupon: ${error.message}`);
  }

  revalidateAdmin();
}

/** Makes a scheduled coupon live right away: the start date is cleared. */
export async function startCouponNow(formData: FormData): Promise<void> {
  const supabase = await requireAdmin();

  const id = requireFormId(formData, "Coupon");

  const { error } = await supabase
    .from("coupons")
    .update({ starts_at: null })
    .eq("id", id);
  if (error) {
    throw new Error(`Failed to start coupon: ${error.message}`);
  }

  revalidateAdmin();
}

export async function markCouponVerified(formData: FormData): Promise<void> {
  const supabase = await requireAdmin();

  const id = requireFormId(formData, "Coupon");

  const { error } = await supabase
    .from("coupons")
    .update({ last_verified_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    throw new Error(`Failed to verify coupon: ${error.message}`);
  }

  revalidateAdmin();
}
