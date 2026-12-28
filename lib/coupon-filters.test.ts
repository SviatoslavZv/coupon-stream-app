import { describe, expect, it } from "vitest";

import {
  filterBrandCoupons,
  filterCategoryCoupons,
  readBrandFilter,
  readCategoryFilters,
} from "@/lib/coupon-filters";
import type { BrandCoupon, CategoryCoupon } from "@/lib/coupons";

const categoryCoupon = (
  id: string,
  fields: Partial<CategoryCoupon>,
): CategoryCoupon => ({
  id,
  type: "sale",
  discountLabel: "20% OFF",
  title: id,
  storeName: "Store",
  storeSlug: "store",
  storeLogoUrl: null,
  lastVerifiedAt: null,
  subcategory: null,
  gender: null,
  brand: null,
  brandSlug: null,
  ...fields,
});

describe("filterCategoryCoupons", () => {
  const coupons = [
    categoryCoupon("a", { gender: "women", brand: "Nike" }),
    categoryCoupon("b", { gender: "men", brand: "Nike" }),
    categoryCoupon("c", { gender: "women", brand: "Vans" }),
  ];

  it("keeps the coupons that match every filter, in the given order", () => {
    const ids = (list: CategoryCoupon[]) => list.map((coupon) => coupon.id);
    expect(ids(filterCategoryCoupons(coupons, { brand: "Nike" }))).toEqual([
      "a",
      "b",
    ]);
    expect(
      ids(filterCategoryCoupons(coupons, { brand: "Nike", gender: "women" })),
    ).toEqual(["a"]);
    expect(ids(filterCategoryCoupons(coupons, {}))).toEqual(["a", "b", "c"]);
  });
});

describe("filterBrandCoupons", () => {
  const coupons: BrandCoupon[] = ["shoes", "bags", null].map(
    (category, index) => ({
      id: String(index),
      type: "code",
      discountLabel: "10% OFF",
      title: "t",
      storeName: "Store",
      storeSlug: "store",
      storeLogoUrl: null,
      lastVerifiedAt: null,
      category,
    }),
  );

  it("narrows to one category, or keeps all without one", () => {
    expect(filterBrandCoupons(coupons, "bags").map((c) => c.id)).toEqual(["1"]);
    expect(filterBrandCoupons(coupons, undefined)).toHaveLength(3);
  });
});

describe("readCategoryFilters and readBrandFilter", () => {
  it("reads the filters from the address, empty ones as unset", () => {
    expect(
      readCategoryFilters(new URLSearchParams("brand=Nike&gender=&utm_x=1")),
    ).toEqual({ subcategory: undefined, gender: undefined, brand: "Nike" });
    expect(readBrandFilter(new URLSearchParams("category=shoes"))).toBe(
      "shoes",
    );
    expect(readBrandFilter(new URLSearchParams(""))).toBeUndefined();
  });
});
