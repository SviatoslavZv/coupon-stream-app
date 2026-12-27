// lib/page-snippet.ts

import { readDiscountLabel } from "@/lib/coupon-templates";
import { compareDiscountLabels } from "@/lib/discount-rank";
import { pluralize } from "@/lib/utils";

/**
 * Search results cut titles at about 60 characters; the root layout adds
 * " | CouponCreek" (14) to every title, which leaves this much for ours.
 */
export const TITLE_LIMIT = 46;

/** Search results cut descriptions at about 160 characters. */
export const DESCRIPTION_LIMIT = 160;

/** What a snippet needs to know about one live coupon. */
export interface SnippetCoupon {
  discountLabel: string;
  type: string;
  /** The store that offers it: brand and category pages name the stores */
  storeName?: string;
}

/**
 * True when one of the coupons is a code. The title, the store heading and the
 * FAQ all ask this one function, so they never disagree about "promo codes".
 */
export function hasPromoCode(coupons: readonly { type: string }[]): boolean {
  return coupons.some((coupon) => coupon.type === "code");
}

/** "Promo Codes & Coupons" only when a code is there to back it; "Coupons" stays for search */
export function couponsHeading(hasCode: boolean): string {
  return hasCode ? "Promo Codes & Coupons" : "Coupons & Deals";
}

/** "December 2026" for descriptions and "Dec 2026" for titles, in US English */
export function snippetMonths(now: Date = new Date()) {
  return {
    month: now.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    shortMonth: now.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    }),
  };
}

export interface PageSnippet {
  title: string;
  description: string;
}

/**
 * The best discount we can honestly print, as "Up to 60% Off" for the title and
 * "up to 60%" for the description. Only plain "X% / $X OFF" labels count, so
 * FREE SHIPPING, SALE, BOGO and ranges never turn into a made-up number.
 */
export function bestReadableDiscount(labels: readonly string[]) {
  const readable = labels
    .filter((label) => readDiscountLabel(label) !== null)
    .sort(compareDiscountLabels);
  return readable.length > 0 ? readDiscountLabel(readable[0]) : null;
}

/** "at Famous Footwear", "at Bloomingdale's and Zulily", "at 4 stores"; short: always the count */
export function storesPhrase(
  storeNames: readonly string[],
  short: boolean,
): string {
  const stores = [...new Set(storeNames)];
  if (stores.length === 0) return "";
  if (stores.length === 1 && !short) return `at ${stores[0]}`;
  if (stores.length === 2 && !short) return `at ${stores[0]} and ${stores[1]}`;
  return `at ${pluralize(stores.length, "store")}`;
}

/**
 * Title and description of a store, brand or category page, built only from
 * what is live on it right now: no codes, no end dates, no promise the coupons
 * cannot keep.
 */
export function buildPageSnippet({
  name,
  coupons,
  month,
  shortMonth,
  namesStores,
  totals,
}: {
  /** Store, brand or category name, as shown on the page */
  name: string;
  /** Live coupons only: started and not expired */
  coupons: readonly SnippetCoupon[];
  /** "December 2026" */
  month: string;
  /** "Dec 2026" */
  shortMonth: string;
  /** Brand and category pages say which stores have the offers; a store page does not */
  namesStores: boolean;
  /**
   * The real totals when `coupons` is only a showcase (lib/showcase.ts): the
   * best offers decide the discount, the totals decide the counts
   */
  totals?: { offers: number; storeNames: readonly string[] };
}): PageSnippet {
  const discount = bestReadableDiscount(coupons.map((c) => c.discountLabel));
  // "Coupons" stays in every version: people search "<name> coupon"
  const middles = [couponsHeading(hasPromoCode(coupons)), "Coupons"];
  const withDiscount = (middle: string) =>
    discount ? `${name} ${middle}: ${discount.title}` : `${name} ${middle}`;

  // Too long: drop the month first, then the long middle; the name and the number stay
  const titles = [
    `${withDiscount(middles[0])} – ${shortMonth}`,
    withDiscount(middles[0]),
    withDiscount(middles[1]),
  ];
  const title =
    titles.find((candidate) => candidate.length <= TITLE_LIMIT) ??
    titles[titles.length - 1];

  const offerCount = totals?.offers ?? coupons.length;

  if (offerCount === 0) {
    return {
      title,
      description: `Find the latest ${name} coupons and deals for ${month} on CouponCreek.`,
    };
  }

  const count =
    offerCount === 1
      ? `1 active ${name} coupon`
      : `${pluralize(offerCount, `active ${name} coupon`)} and deals`;
  const storeNames = !namesStores
    ? []
    : (totals?.storeNames ??
      coupons.flatMap((coupon) =>
        coupon.storeName ? [coupon.storeName] : [],
      ));
  const including = discount ? `, including ${discount.amount} off` : "";
  const sentence = (short: boolean) => {
    const stores = storesPhrase(storeNames, short);
    return `${count}${stores ? ` ${stores}` : ""}${including}.`;
  };

  // Too long: drop the second sentence, then name the stores by their number only
  const descriptions = [
    `${sentence(false)} Hand-picked offers, updated ${month}.`,
    sentence(false),
    sentence(true),
  ];
  const description =
    descriptions.find((candidate) => candidate.length <= DESCRIPTION_LIMIT) ??
    descriptions[descriptions.length - 1];

  return { title, description };
}
