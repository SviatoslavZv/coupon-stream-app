// lib/coupon-form-values.ts

import type { CouponFormValues } from "@/components/admin/CouponForm";
import type { Tables } from "@/types/supabase";

type CouponFormRow = Pick<
  Tables<"coupons">,
  | "id"
  | "store_id"
  | "type"
  | "discount_label"
  | "title"
  | "code"
  | "description"
  | "starts_at"
  | "expires_at"
  | "category"
  | "subcategory"
  | "gender"
  | "brand"
  | "affiliate_link"
  | "image_url"
>;

/** A saved coupon as the coupon form's values: for editing it. */
export function couponFormValues(coupon: CouponFormRow): CouponFormValues {
  return {
    id: coupon.id,
    storeId: coupon.store_id,
    type: coupon.type,
    discountLabel: coupon.discount_label,
    title: coupon.title,
    code: coupon.code ?? undefined,
    description: coupon.description,
    startsAt: coupon.starts_at,
    expiresAt: coupon.expires_at,
    category: coupon.category,
    subcategory: coupon.subcategory,
    gender: coupon.gender,
    brand: coupon.brand,
    affiliateLink: coupon.affiliate_link,
    imageUrl: coupon.image_url,
  };
}

/**
 * The same values for "Duplicate": a new coupon, so no id,
 * and no dates — a copied offer gets its own start and end.
 */
export function duplicatedCouponFormValues(
  coupon: CouponFormRow,
): CouponFormValues {
  return {
    ...couponFormValues(coupon),
    id: undefined,
    startsAt: undefined,
    expiresAt: undefined,
  };
}
