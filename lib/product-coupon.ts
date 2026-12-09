// lib/product-coupon.ts

import type { CouponFormValues } from "@/components/admin/CouponForm";
import { replaceBrandPrefix } from "@/lib/product-title";
import { isoDateInDays } from "@/lib/utils";

/** Product prices change often: a sale coupon for one product lives a week, then we check it again */
export const PRODUCT_COUPON_DAYS = 7;

/** The only currency we show prices in: the site is for US shoppers */
export const PRODUCT_COUPON_CURRENCY = "USD";

/** "$69" for whole dollars, "$34.95" otherwise */
export function formatUsd(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

/**
 * Whole percent saved, rounded down so we never promise more than the store gives:
 * $34.95 instead of $69 is 49.3% → 49.
 */
export function discountPercent(price: number, was: number): number {
  return Math.floor((1 - price / was) * 100);
}

export interface ProductOnSale {
  title: string;
  brand?: string;
  price: number;
  was: number;
  currency?: string;
}

/** True when the page gave us a real discount in dollars that a sale coupon can be built from */
export function isUsdSale(
  product: Partial<ProductOnSale>,
): product is ProductOnSale {
  return (
    product.currency === PRODUCT_COUPON_CURRENCY &&
    typeof product.price === "number" &&
    typeof product.was === "number" &&
    product.was > product.price &&
    discountPercent(product.price, product.was) >= 1
  );
}

/** The brand as it is written in our brands table, or null when we don't have that brand */
export function matchKnownBrand(
  brand: string | undefined,
  knownBrands: readonly string[],
): string | null {
  if (!brand) return null;
  const wanted = brand.trim().toLowerCase();
  return knownBrands.find((name) => name.toLowerCase() === wanted) ?? null;
}

/**
 * Starting values of a sale coupon for one product, in our usual format:
 * title "Brixton Wheaton Hoodie for $34.95", label "49% OFF",
 * description "On sale for $34.95, down from $69.", a week to live.
 * Everything stays editable in the form; the admin checks the prices against the page.
 *
 * Brand: the product's own brand when we know it; otherwise the store's name when the store
 * is a brand itself (Ecko's Shopify says "ThreadC", the licensee; the store is "Ecko Unltd").
 */
export function buildProductCouponDraft({
  product,
  storeId,
  storeName,
  affiliateLink,
  imageUrl,
  knownBrands,
  today = new Date(),
}: {
  product: ProductOnSale;
  storeId: string;
  storeName?: string;
  affiliateLink: string | null;
  imageUrl?: string;
  knownBrands: readonly string[];
  today?: Date;
}): CouponFormValues {
  const brand =
    matchKnownBrand(product.brand, knownBrands) ??
    matchKnownBrand(storeName, knownBrands);
  const name = replaceBrandPrefix(
    product.title,
    "",
    brand ?? product.brand ?? "",
  );
  const price = formatUsd(product.price);

  return {
    storeId,
    type: "sale",
    discountLabel: `${discountPercent(product.price, product.was)}% OFF`,
    title: `${name} for ${price}`,
    description: `On sale for ${price}, down from ${formatUsd(product.was)}.`,
    expiresAt: isoDateInDays(PRODUCT_COUPON_DAYS, today),
    brand,
    affiliateLink,
    imageUrl: imageUrl ?? null,
  };
}
