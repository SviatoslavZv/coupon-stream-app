// lib/store-coupons.ts
//
// How a store page splits its coupons: the live ones, best first, and a short
// archive of the most recently expired. Done by the loader, not the page, so
// the page component never reads the clock: the day change
// (app/api/cron/day-change) rebuilds the page when a coupon moves between the two.

import { isCouponExpired, isCouponStarted } from "@/lib/utils";
import { compareCoupons } from "@/lib/discount-rank";
import type { Coupon } from "@/types";

/** How many expired coupons to show: enough to prove the store is tracked, not a wall of dead codes */
export const MAX_EXPIRED_SHOWN = 5;

/** A coupon as the database returns it, before the split */
export type DatedCoupon = Coupon & { startsAt: string | null };

export interface StoreCoupons {
  /** Started and not expired, best first */
  active: Coupon[];
  /** The most recently expired first, at most MAX_EXPIRED_SHOWN */
  expired: Coupon[];
}

function withoutStart(coupon: DatedCoupon): Coupon {
  const { startsAt, ...rest } = coupon;
  void startsAt; // only needed for the split, not on the page
  return rest;
}

export function splitStoreCoupons(
  coupons: readonly DatedCoupon[],
  now: Date = new Date(),
): StoreCoupons {
  // A coupon added ahead of its start stays off the page until that day
  const started = coupons.filter((c) => isCouponStarted(c.startsAt, now));

  const active = started
    .filter((c) => !isCouponExpired(c.expiresAt, now))
    .map(withoutStart)
    .sort(compareCoupons);

  // Dates are "YYYY-MM-DD", so comparing the strings compares the days
  const expired = started
    .filter((c) => isCouponExpired(c.expiresAt, now))
    .map(withoutStart)
    .sort((a, b) => b.expiresAt.localeCompare(a.expiresAt))
    .slice(0, MAX_EXPIRED_SHOWN);

  return { active, expired };
}
