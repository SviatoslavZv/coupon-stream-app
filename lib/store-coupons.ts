// lib/store-coupons.ts
//
// How a store page splits its coupons: the live ones, best first, and a short
// archive of the most recently expired. Done by the loader, not the page, so
// the page component never reads the clock: the day change
// (app/api/cron/day-change) rebuilds the page when a coupon moves between the two.

import { isCouponExpired, isCouponStarted } from "@/lib/utils";
import { compareRankedCoupons } from "@/lib/discount-rank";
import type { Coupon } from "@/types";

/** How many expired coupons to show: enough to prove the store is tracked, not a wall of dead codes */
export const MAX_EXPIRED_SHOWN = 5;

/** How many live coupons the store page shows before "Show more"; the rest stay in the HTML */
export const FIRST_COUPONS_SHOWN = 10;

/** A coupon as the database returns it, before the split */
export type DatedCoupon = Coupon & {
  startsAt: string | null;
  /** When the coupon was added or last edited */
  changedAt: string | null;
};

export interface StoreCoupons {
  /** Started and not expired, best first (lib/discount-rank.ts couponTier) */
  active: Coupon[];
  /** The most recently expired first, at most MAX_EXPIRED_SHOWN */
  expired: Coupon[];
  /**
   * The last real change to the store's offers: a coupon added, edited or
   * checked. Null when the store has none. Never "today" by default: a date
   * that moves without a change would be a fake freshness signal.
   */
  updatedAt: string | null;
}

function toPageCoupon(coupon: DatedCoupon): Coupon {
  // Only needed for the split and the date, not on the page
  const { startsAt, changedAt, ...rest } = coupon;
  void startsAt;
  void changedAt;
  return rest;
}

/** The latest of the given timestamps, or null when there are none */
function latest(dates: readonly (string | null)[]): string | null {
  let best: string | null = null;
  let bestTime = -Infinity;
  for (const date of dates) {
    if (!date) continue;
    const time = new Date(date).getTime();
    if (time > bestTime) {
      best = date;
      bestTime = time;
    }
  }
  return best;
}

export function splitStoreCoupons(
  coupons: readonly DatedCoupon[],
  now: Date = new Date(),
): StoreCoupons {
  // A coupon added ahead of its start stays off the page until that day
  const started = coupons.filter((c) => isCouponStarted(c.startsAt, now));

  const active = started
    .filter((c) => !isCouponExpired(c.expiresAt, now))
    .sort((a, b) => compareRankedCoupons(a, b, now))
    .map(toPageCoupon);

  // Dates are "YYYY-MM-DD", so comparing the strings compares the days
  const expired = started
    .filter((c) => isCouponExpired(c.expiresAt, now))
    .sort((a, b) => b.expiresAt.localeCompare(a.expiresAt))
    .slice(0, MAX_EXPIRED_SHOWN)
    .map(toPageCoupon);

  const updatedAt = latest(
    started.flatMap((c) => [c.changedAt, c.lastVerifiedAt ?? null]),
  );

  return { active, expired, updatedAt };
}
