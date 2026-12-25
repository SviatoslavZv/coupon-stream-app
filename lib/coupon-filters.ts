// lib/coupon-filters.ts
//
// Filters on the category and brand pages. Each page loads its live coupons
// once (lib/coupons.ts) and narrows that list here, so a filter click does
// not query the database again.

import type { BrandCoupon, CategoryCoupon } from "@/lib/coupons";

export interface CategoryFilters {
  subcategory?: string;
  gender?: string;
  brand?: string;
}

/** The coupons that match every filter that is set; the order stays as given */
export function filterCategoryCoupons(
  coupons: readonly CategoryCoupon[],
  { subcategory, gender, brand }: CategoryFilters,
): CategoryCoupon[] {
  return coupons.filter(
    (coupon) =>
      (!subcategory || coupon.subcategory === subcategory) &&
      (!gender || coupon.gender === gender) &&
      (!brand || coupon.brand === brand),
  );
}

/** A brand's coupons in one category, or all of them when no category is set */
export function filterBrandCoupons(
  coupons: readonly BrandCoupon[],
  category: string | undefined,
): BrandCoupon[] {
  return category
    ? coupons.filter((coupon) => coupon.category === category)
    : [...coupons];
}
