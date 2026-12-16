// lib/admin-filters.test.ts

import { describe, expect, it } from "vitest";
import { filterAdminCoupons } from "@/lib/admin-filters";
import type { AdminCouponRow } from "@/lib/admin-coupons";

function coupon(overrides: Partial<AdminCouponRow>): AdminCouponRow {
  return {
    id: "id",
    type: "sale",
    discountLabel: "25% OFF",
    title: "25% Off Select Styles",
    description: "Save 25% on select styles at Zulily.",
    startsAt: null,
    expiresAt: "2099-12-31",
    storeId: "zulily",
    storeName: "Zulily",
    imageUrl: "https://cdn.shopify.com/a.jpg",
    category: "shoes",
    checkLink: null,
    ...overrides,
  };
}

const COUPONS = [
  coupon({ id: "complete" }),
  coupon({ id: "no-photo", imageUrl: null }),
  coupon({ id: "no-category", category: null }),
  coupon({ id: "expired-no-photo", imageUrl: null, expiresAt: "2020-01-01" }),
  coupon({ id: "scheduled", startsAt: "2099-01-01" }),
];

function ids(status: Parameters<typeof filterAdminCoupons>[1]["status"]) {
  return filterAdminCoupons(COUPONS, { status }).map((item) => item.id);
}

describe("filterAdminCoupons", () => {
  it("shows live coupons without a photo, but not expired ones", () => {
    expect(ids("no-image")).toEqual(["no-photo"]);
  });

  it("shows live coupons without a category", () => {
    expect(ids("no-category")).toEqual(["no-category"]);
  });

  it("keeps the old filters as they were", () => {
    expect(ids("all")).toHaveLength(5);
    expect(ids("active")).toEqual(["complete", "no-photo", "no-category"]);
    expect(ids("expired")).toEqual(["expired-no-photo"]);
  });

  it("keeps coupons that have not started out of Active, under Scheduled", () => {
    expect(ids("scheduled")).toEqual(["scheduled"]);
    expect(ids("active")).not.toContain("scheduled");
  });
});
