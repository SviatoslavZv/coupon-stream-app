import { describe, expect, it } from "vitest";
import {
  MAX_EXPIRED_SHOWN,
  splitStoreCoupons,
  type DatedCoupon,
} from "@/lib/store-coupons";

const NOW = new Date("2026-12-26T12:00:00Z");

function coupon(
  id: string,
  expiresAt: string,
  extra: Partial<DatedCoupon> = {},
): DatedCoupon {
  return {
    id,
    type: "sale",
    discountLabel: "10% OFF",
    title: id,
    description: "",
    startsAt: null,
    changedAt: null,
    expiresAt,
    lastVerifiedAt: null,
    imageUrl: null,
    ...extra,
  };
}

describe("splitStoreCoupons", () => {
  it("keeps a coupon live through its last day and drops the start date", () => {
    const { active, expired } = splitStoreCoupons(
      [coupon("today", "2026-12-26"), coupon("yesterday", "2026-12-25")],
      NOW,
    );
    expect(active.map((c) => c.id)).toEqual(["today"]);
    expect(expired.map((c) => c.id)).toEqual(["yesterday"]);
    expect(active[0]).not.toHaveProperty("startsAt");
  });

  it("hides coupons that have not started, live or expired", () => {
    const { active, expired } = splitStoreCoupons(
      [coupon("later", "2027-01-31", { startsAt: "2026-12-27" })],
      NOW,
    );
    expect(active).toEqual([]);
    expect(expired).toEqual([]);
  });

  it("puts a coupon checked in the last 30 days above a bigger unchecked one", () => {
    const { active } = splitStoreCoupons(
      [
        coupon("big", "2027-01-31", { discountLabel: "60% OFF" }),
        coupon("checked", "2027-01-31", {
          discountLabel: "10% OFF",
          lastVerifiedAt: "2026-12-20T10:00:00Z",
        }),
      ],
      NOW,
    );
    expect(active.map((c) => c.id)).toEqual(["checked", "big"]);
  });

  it("dates the store by its latest real change, not by today", () => {
    const { updatedAt } = splitStoreCoupons(
      [
        coupon("a", "2027-01-31", { changedAt: "2026-12-20T08:00:00Z" }),
        coupon("b", "2027-01-31", {
          changedAt: "2026-12-01T08:00:00Z",
          lastVerifiedAt: "2026-12-22T08:00:00Z",
        }),
      ],
      NOW,
    );
    expect(updatedAt).toBe("2026-12-22T08:00:00Z");
    expect(splitStoreCoupons([], NOW).updatedAt).toBeNull();
  });

  it("sorts live coupons best first", () => {
    const { active } = splitStoreCoupons(
      [
        coupon("small", "2027-01-31", { discountLabel: "10% OFF" }),
        coupon("big", "2027-01-31", { discountLabel: "40% OFF" }),
      ],
      NOW,
    );
    expect(active.map((c) => c.id)).toEqual(["big", "small"]);
  });

  it("shows the most recently expired first, up to the limit", () => {
    const old = Array.from({ length: MAX_EXPIRED_SHOWN + 2 }, (_, i) =>
      coupon(`e${i}`, `2026-12-${String(10 + i).padStart(2, "0")}`),
    );
    const { expired } = splitStoreCoupons(old, NOW);
    expect(expired).toHaveLength(MAX_EXPIRED_SHOWN);
    expect(expired[0].id).toBe(`e${MAX_EXPIRED_SHOWN + 1}`);
  });
});
