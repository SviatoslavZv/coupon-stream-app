// lib/amazon-check.ts

import type { ShopLinkCheckStatus } from "@/lib/constants/shop-links";
import type {
  AmazonProduct,
  UnreadableProduct,
} from "@/lib/partnerboost-products";

/**
 * What the nightly Amazon check decides about one link. Pure: the request and
 * the database writes live in lib/amazon-recheck.ts.
 *
 * Rule of thumb: when in doubt, change nothing. Leaving an old status by mistake
 * costs little; marking a live product "not found" by mistake takes it off the site.
 */

/** What PartnerBoost told us about one ASIN we asked for */
export type CheckOutcome =
  | { kind: "found"; product: AmazonProduct }
  /** Not in the answer, and the answer is trustworthy */
  | { kind: "missing" }
  /** In the answer, but in a form we could not read */
  | { kind: "unreadable"; problem: string }
  /** Not in the answer, but the answer is too broken to believe that */
  | { kind: "unconfirmed" };

export interface CheckUpdate {
  check_status: ShopLinkCheckStatus;
  coupon_percent?: number | null;
  last_checked_at?: string;
}

/**
 * Above this share of unreadable products the whole answer is suspect: PartnerBoost
 * most likely changed its format, and products we failed to read may be the very
 * ones that look "missing".
 */
export const MAX_UNREADABLE_SHARE = 0.25;

/**
 * Whether "not in the answer" can be believed for this batch. Not when an unreadable
 * product has no readable ASIN (it could be any of ours), nor when too many are unreadable.
 */
export function isBatchTrusted(
  requested: number,
  unreadable: readonly UnreadableProduct[],
): boolean {
  if (unreadable.length === 0) return true;
  if (unreadable.some((item) => item.asin === null)) return false;
  return unreadable.length <= requested * MAX_UNREADABLE_SHARE;
}

/** Sorts every requested ASIN into one of the four outcomes */
export function outcomesForBatch(
  asins: readonly string[],
  products: readonly AmazonProduct[],
  unreadable: readonly UnreadableProduct[],
): Map<string, CheckOutcome> {
  const found = new Map(products.map((product) => [product.asin, product]));
  const broken = new Map(
    unreadable.flatMap((item) =>
      item.asin ? [[item.asin, item.problem] as const] : [],
    ),
  );
  const trusted = isBatchTrusted(asins.length, unreadable);

  return new Map(
    asins.map((asin): [string, CheckOutcome] => {
      const product = found.get(asin);
      if (product) return [asin, { kind: "found", product }];
      const problem = broken.get(asin);
      if (problem !== undefined) return [asin, { kind: "unreadable", problem }];
      return [asin, trusted ? { kind: "missing" } : { kind: "unconfirmed" }];
    }),
  );
}

function validCouponPercent(value: number | null): number | null {
  return value !== null && value > 0 && value < 100 ? value : null;
}

/** What to write into the link; null means leave it exactly as it is */
export function decideCheck(
  outcome: CheckOutcome,
  checkedAt: string,
): CheckUpdate | null {
  switch (outcome.kind) {
    case "unreadable":
    case "unconfirmed":
      return null;
    case "missing":
      return { check_status: "not_found" };
    case "found": {
      const { product } = outcome;
      if (!product.inStock) {
        return { check_status: "out_of_stock", last_checked_at: checkedAt };
      }
      if (product.commissionPercent === null) {
        return { check_status: "no_commission", last_checked_at: checkedAt };
      }
      return {
        check_status: "ok",
        coupon_percent: validCouponPercent(product.couponPercent),
        last_checked_at: checkedAt,
      };
    }
  }
}
