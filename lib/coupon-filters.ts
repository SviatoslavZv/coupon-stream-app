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

/** The brand page has one filter */
export const BRAND_FILTER_KEY = "category";

/** What the filters read from: URLSearchParams or Next's read-only version */
type AddressParams = Pick<URLSearchParams, "get">;

/** Reads one filter from the address: the first value, or undefined when empty */
function readParam(params: AddressParams, key: string): string | undefined {
  return params.get(key)?.trim() || undefined;
}

/** The category page filters in the address (?subcategory=…&gender=…&brand=…) */
export function readCategoryFilters(params: AddressParams): CategoryFilters {
  return {
    subcategory: readParam(params, "subcategory"),
    gender: readParam(params, "gender"),
    brand: readParam(params, "brand"),
  };
}

/** The brand page filter in the address (?category=…) */
export function readBrandFilter(params: AddressParams): string | undefined {
  return readParam(params, BRAND_FILTER_KEY);
}
