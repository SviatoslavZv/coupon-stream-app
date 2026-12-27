// lib/discount-rank.ts

// Which discount label is the best one to show for a store.
// Labels are text ("UP TO 60% OFF", "$50 OFF", "FREE SHIPPING"), so each one is turned
// into a rank: a few numbers that compare the way a shopper would.

/** Higher kinds come first: any percent beats any dollar amount, which beats the rest. */
const KIND = {
  other: 0,
  dollars: 1,
  percent: 2,
} as const;

interface DiscountRank {
  kind: (typeof KIND)[keyof typeof KIND];
  /** The size of the discount within its kind: percent or dollars */
  amount: number;
  /** 1 for a sure discount, 0 for "up to": on equal amounts the sure one wins */
  sure: 0 | 1;
}

const PERCENT_PATTERN = /(\d{1,3}(?:\.\d+)?)\s*%/;
// Only an amount followed by "off" is a discount: "From $49", "$44.97", "3 for $99"
// and "Gifts under $26" are prices
const DOLLAR_PATTERN = /\$\s*(\d[\d,]*(?:\.\d+)?)\s*off\b/i;
const UP_TO_PATTERN = /\bup\s+to\b/i;
// "15-50% OFF" is a range: like "up to 50%", the top figure is not for everything
const RANGE_PATTERN = /\d\s*[-–]\s*\d{1,3}\s*%/;
const BOGO_PATTERN = /\bbogo\b|buy one,? get one/i;

function discountRank(label: string): DiscountRank {
  const sure = UP_TO_PATTERN.test(label) || RANGE_PATTERN.test(label) ? 0 : 1;

  const percent = label.match(PERCENT_PATTERN)?.[1];
  if (percent) {
    // "BOGO 50% OFF" is 50% off the second item only: about 25% off the pair
    const share = BOGO_PATTERN.test(label) ? 0.5 : 1;
    return { kind: KIND.percent, amount: Number(percent) * share, sure };
  }

  const dollars = label.match(DOLLAR_PATTERN)?.[1];
  if (dollars) {
    return {
      kind: KIND.dollars,
      amount: Number(dollars.replace(/,/g, "")),
      sure,
    };
  }

  return { kind: KIND.other, amount: 0, sure };
}

/** For Array.sort: a negative number when label a is the better discount. */
export function compareDiscountLabels(a: string, b: string): number {
  const rankA = discountRank(a);
  const rankB = discountRank(b);
  return (
    rankB.kind - rankA.kind ||
    rankB.amount - rankA.amount ||
    rankB.sure - rankA.sure
  );
}

/** The best label of the list, or undefined when the list is empty. */
export function bestDiscountLabel(
  labels: readonly string[],
): string | undefined {
  return [...labels].sort(compareDiscountLabels)[0];
}

/** What a coupon list is ordered by: the label, then a code before a sale, then the sooner end. */
export interface CouponOrder {
  discountLabel: string;
  type: string;
  /** YYYY-MM-DD; text order is date order */
  expiresAt: string;
}

/**
 * For Array.sort on the store, category and brand pages: the best discount first,
 * the same rule as the store card. On equal discounts a code comes before a sale
 * (codes are what shoppers come for), then the coupon that ends sooner.
 */
export function compareCoupons(a: CouponOrder, b: CouponOrder): number {
  return (
    compareDiscountLabels(a.discountLabel, b.discountLabel) ||
    Number(b.type === "code") - Number(a.type === "code") ||
    a.expiresAt.localeCompare(b.expiresAt)
  );
}

/** A check older than this no longer lifts a coupon to the top */
export const FRESH_VERIFICATION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** What the store page orders by: the list order plus when the coupon was last checked */
export interface RankedCouponOrder extends CouponOrder {
  lastVerifiedAt?: string | null;
}

/** A label with a figure in it: "30% OFF", "$20 OFF", not "FREE SHIPPING" */
export function hasDiscountFigure(label: string): boolean {
  return discountRank(label).kind !== KIND.other;
}

/**
 * The step of the store page a coupon stands on, best first. Shoppers decide
 * on the first few cards, so the most trustworthy and most valuable come first:
 * 0 checked by us in the last 30 days, 1 a code with a figure, 2 a sale with a
 * figure, 3 everything without a figure (free shipping, new arrivals).
 */
export function couponTier(
  coupon: RankedCouponOrder,
  now: Date = new Date(),
): 0 | 1 | 2 | 3 {
  if (coupon.lastVerifiedAt) {
    const age = now.getTime() - new Date(coupon.lastVerifiedAt).getTime();
    if (age <= FRESH_VERIFICATION_DAYS * MS_PER_DAY) return 0;
  }
  if (!hasDiscountFigure(coupon.discountLabel)) return 3;
  return coupon.type === "code" ? 1 : 2;
}

/** For Array.sort on the store page: by step, then by the list order within a step */
export function compareRankedCoupons(
  a: RankedCouponOrder,
  b: RankedCouponOrder,
  now: Date = new Date(),
): number {
  return couponTier(a, now) - couponTier(b, now) || compareCoupons(a, b);
}
