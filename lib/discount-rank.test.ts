// lib/discount-rank.test.ts

import { describe, expect, it } from "vitest";
import {
  bestDiscountLabel,
  compareCoupons,
  compareDiscountLabels,
  compareRankedCoupons,
  couponTier,
} from "@/lib/discount-rank";

function sorted(labels: string[]): string[] {
  return [...labels].sort(compareDiscountLabels);
}

describe("compareDiscountLabels", () => {
  it("puts percents first, then dollars, then everything else", () => {
    expect(sorted(["FREE SHIPPING", "$50 OFF", "10% OFF"])).toEqual([
      "10% OFF",
      "$50 OFF",
      "FREE SHIPPING",
    ]);
  });

  it("puts the bigger amount first within a kind", () => {
    expect(sorted(["20% OFF", "UP TO 60% OFF", "EXTRA 30% OFF"])).toEqual([
      "UP TO 60% OFF",
      "EXTRA 30% OFF",
      "20% OFF",
    ]);
    expect(sorted(["$10 OFF", "$1,200 OFF", "UP TO $150 OFF"])).toEqual([
      "$1,200 OFF",
      "UP TO $150 OFF",
      "$10 OFF",
    ]);
  });

  it("puts a sure discount before an 'up to' one of the same size", () => {
    expect(sorted(["UP TO 40% OFF", "40% OFF"])).toEqual([
      "40% OFF",
      "UP TO 40% OFF",
    ]);
  });

  it("counts BOGO 50% OFF as about 25% off the pair", () => {
    expect(sorted(["BOGO 50% OFF", "30% OFF", "20% OFF"])).toEqual([
      "30% OFF",
      "BOGO 50% OFF",
      "20% OFF",
    ]);
  });
});

describe("labels from the live site (14 December 2026)", () => {
  it("does not take prices for dollar discounts", () => {
    expect(
      sorted(["From $49", "$44.97", "3 FOR $99", "GIFTS UNDER $26", "$5 Off"]),
    ).toEqual(["$5 Off", "From $49", "$44.97", "3 FOR $99", "GIFTS UNDER $26"]);
    expect(sorted(["From $316", "$25 OFF $150"])).toEqual([
      "$25 OFF $150",
      "From $316",
    ]);
  });

  it("reads a percent range like 'up to' its top figure", () => {
    expect(sorted(["15-50% OFF", "50% OFF", "40% OFF"])).toEqual([
      "50% OFF",
      "15-50% OFF",
      "40% OFF",
    ]);
  });

  it("ignores letter case", () => {
    expect(sorted(["Up to 30% Off", "30% OFF", "Free Shipping"])).toEqual([
      "30% OFF",
      "Up to 30% Off",
      "Free Shipping",
    ]);
  });
});

describe("bestDiscountLabel", () => {
  it("picks the best label and leaves the list as it was", () => {
    const labels = ["FREE SHIPPING", "25% OFF", "$50 OFF"];
    expect(bestDiscountLabel(labels)).toBe("25% OFF");
    expect(labels).toEqual(["FREE SHIPPING", "25% OFF", "$50 OFF"]);
  });

  it("returns undefined for an empty list", () => {
    expect(bestDiscountLabel([])).toBeUndefined();
  });
});

describe("compareCoupons", () => {
  const coupon = (discountLabel: string, type: string, expiresAt: string) => ({
    discountLabel,
    type,
    expiresAt,
  });

  it("orders by discount, then a code before a sale, then the sooner end", () => {
    const coupons = [
      coupon("30% OFF", "sale", "2026-12-20"),
      coupon("UP TO 40% OFF", "sale", "2026-12-31"),
      coupon("30% OFF", "code", "2026-12-31"),
      coupon("30% OFF", "sale", "2026-12-17"),
    ];

    expect(
      [...coupons]
        .sort(compareCoupons)
        .map((c) => `${c.discountLabel} ${c.type} ${c.expiresAt}`),
    ).toEqual([
      "UP TO 40% OFF sale 2026-12-31",
      "30% OFF code 2026-12-31",
      "30% OFF sale 2026-12-17",
      "30% OFF sale 2026-12-20",
    ]);
  });
});

describe("couponTier", () => {
  const now = new Date("2026-12-27T12:00:00Z");
  const base = { expiresAt: "2027-01-31", lastVerifiedAt: null };

  it("ranks checked, then codes, then sales, then offers without a figure", () => {
    expect(
      couponTier(
        {
          ...base,
          type: "sale",
          discountLabel: "FREE SHIPPING",
          lastVerifiedAt: "2026-12-26T09:00:00Z",
        },
        now,
      ),
    ).toBe(0);
    expect(
      couponTier({ ...base, type: "code", discountLabel: "20% OFF" }, now),
    ).toBe(1);
    expect(
      couponTier({ ...base, type: "sale", discountLabel: "$30 OFF" }, now),
    ).toBe(2);
    expect(
      couponTier(
        { ...base, type: "code", discountLabel: "FREE SHIPPING" },
        now,
      ),
    ).toBe(3);
  });

  it("stops lifting a coupon 30 days after its check", () => {
    const old = {
      ...base,
      type: "sale",
      discountLabel: "20% OFF",
      lastVerifiedAt: "2026-11-20T09:00:00Z",
    };
    expect(couponTier(old, now)).toBe(2);
  });

  it("orders by step first, then by discount within a step", () => {
    const list = [
      { ...base, type: "sale", discountLabel: "70% OFF" },
      { ...base, type: "code", discountLabel: "15% OFF" },
      { ...base, type: "code", discountLabel: "25% OFF" },
    ];
    expect(
      [...list]
        .sort((a, b) => compareRankedCoupons(a, b, now))
        .map((c) => c.discountLabel),
    ).toEqual(["25% OFF", "15% OFF", "70% OFF"]);
  });
});
