// lib/admin-dashboard.ts

import type { AdminCouponRow } from "@/lib/admin-coupons";
import type { AdminGuideRow } from "@/lib/admin-guides";
import type { AdminShopLink } from "@/lib/shop-links";
import type { Store } from "@/types";
import { EXPIRING_SOON_DAYS } from "@/lib/constants/admin";
import { isCouponExpired, isCouponLive, isoDateInDays } from "@/lib/utils";

export interface DashboardCounts {
  stores: number;
  activeCoupons: number;
  scheduledCoupons: number;
  expiredCoupons: number;
  activeLinks: number;
  publishedGuides: number;
}

export interface DashboardSummary {
  counts: DashboardCounts;
  /** Active coupons whose last day is today or within EXPIRING_SOON_DAYS, soonest first. */
  expiringCoupons: AdminCouponRow[];
  /** Active links the nightly check marked as not found, out of stock or without commission. */
  problemLinks: AdminShopLink[];
  draftGuides: AdminGuideRow[];
}

/** Everything the dashboard shows, computed from the admin lists. Pure function. */
export function buildDashboardSummary(
  data: {
    stores: readonly Store[];
    coupons: readonly AdminCouponRow[];
    links: readonly AdminShopLink[];
    guides: readonly AdminGuideRow[];
  },
  now: Date = new Date(),
): DashboardSummary {
  const openCoupons = data.coupons.filter(
    (coupon) => !isCouponExpired(coupon.expiresAt, now),
  );
  const activeCoupons = openCoupons.filter((coupon) =>
    isCouponLive(coupon.startsAt, coupon.expiresAt, now),
  );
  const lastSoonDay = isoDateInDays(EXPIRING_SOON_DAYS, now);
  const draftGuides = data.guides.filter((guide) => !guide.isPublished);

  return {
    counts: {
      stores: data.stores.length,
      activeCoupons: activeCoupons.length,
      scheduledCoupons: openCoupons.length - activeCoupons.length,
      expiredCoupons: data.coupons.length - openCoupons.length,
      activeLinks: data.links.filter((link) => link.isActive).length,
      publishedGuides: data.guides.length - draftGuides.length,
    },
    // Dates are YYYY-MM-DD strings, so comparing them as text compares them as dates.
    // A coupon without a date never expires, so it is never "soon".
    expiringCoupons: activeCoupons
      .filter(
        (coupon) =>
          Boolean(coupon.expiresAt) && coupon.expiresAt <= lastSoonDay,
      )
      .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt)),
    problemLinks: data.links.filter(
      (link) =>
        link.isActive && link.checkStatus !== null && link.checkStatus !== "ok",
    ),
    draftGuides,
  };
}
