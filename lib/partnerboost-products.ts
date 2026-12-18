// lib/partnerboost-products.ts

import { z } from "zod";

/**
 * Turning one PartnerBoost product into ours. Pure: no requests, no secrets,
 * so it can be tested on its own. lib/partnerboost.ts sends the requests.
 */

// ── API product format ─────────────────────────────────

const RawProductSchema = z.object({
  product_id: z.string(),
  asin: z.string().regex(/^[A-Z0-9]{10}$/),
  parent_asin: z.string().nullish(),
  product_name: z.string(),
  image: z.string().nullish(),
  brand_id: z.number(),
  brand_name: z.string(),
  category: z.string().nullish(),
  subcategory: z.string().nullish(),
  coupon: z.string().nullish(),
  discount: z.string().nullish(),
  commission: z.string().nullish(),
  original_price: z.string().nullish(),
  discount_price: z.string().nullish(),
  rating: z.string().nullish(),
  reviews: z.number().nullish(),
  availability: z.string().nullish(),
  update_time: z.string().nullish(),
});

type RawProduct = z.infer<typeof RawProductSchema>;

// ── Our product ────────────────────────────────────────

export interface AmazonProduct {
  productId: string;
  asin: string;
  parentAsin: string;
  name: string;
  imageUrl: string | null;
  brandId: number;
  brandName: string;
  category: string | null;
  subcategory: string | null;
  couponPercent: number | null;
  discountPercent: number | null;
  commissionPercent: number | null;
  currentPrice: string | null;
  listPrice: string | null;
  rating: number | null;
  reviews: number;
  inStock: boolean;
  updatedOn: string | null;
}

/** A product PartnerBoost sent that did not match the format we expect. */
export interface UnreadableProduct {
  /** Its ASIN when even that much could be read, else null */
  asin: string | null;
  /** Which fields broke and how, for the logs and the admin */
  problem: string;
}

// ── Helpers ────────────────────────────────────────────

function textOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function parsePercent(value: string | null | undefined): number | null {
  const match = value?.match(/(\d+(?:\.\d+)?)\s*%/);
  if (!match) return null;
  const percent = Number(match[1]);
  return percent > 0 ? percent : null;
}

function parseRating(value: string | null | undefined): number | null {
  const rating = Number(value);
  return Number.isFinite(rating) && rating > 0 ? rating : null;
}

export function toHttps(url: string | null | undefined): string | null {
  if (!url) return null;
  const secure = url.trim().replace(/^http:\/\//i, "https://");
  return secure.startsWith("https://") ? secure : null;
}

function mapProduct(raw: RawProduct): AmazonProduct {
  return {
    productId: raw.product_id,
    asin: raw.asin,
    parentAsin: textOrNull(raw.parent_asin) ?? raw.asin,
    name: raw.product_name.trim(),
    imageUrl: toHttps(raw.image),
    brandId: raw.brand_id,
    brandName: raw.brand_name.trim(),
    category: textOrNull(raw.category),
    subcategory: textOrNull(raw.subcategory),
    couponPercent: parsePercent(raw.coupon),
    discountPercent: parsePercent(raw.discount),
    commissionPercent: parsePercent(raw.commission),
    currentPrice: textOrNull(raw.discount_price),
    listPrice: textOrNull(raw.original_price),
    rating: parseRating(raw.rating),
    reviews: raw.reviews ?? 0,
    inStock: raw.availability === "IN_STOCK",
    updatedOn: textOrNull(raw.update_time),
  };
}

/** Up to three problems are enough to see the cause; a broken format repeats itself */
const MAX_PROBLEMS_SHOWN = 3;

/** "discount_price: Invalid input: expected string, received number" */
function describeProblem(issues: readonly z.core.$ZodIssue[]): string {
  return issues
    .slice(0, MAX_PROBLEMS_SHOWN)
    .map((issue) => `${issue.path.join(".") || "product"}: ${issue.message}`)
    .join("; ");
}

/** The ASIN of a product that failed the format, if it has a readable one */
function asinOf(item: unknown): string | null {
  if (typeof item !== "object" || item === null || !("asin" in item)) {
    return null;
  }
  const asin = item.asin;
  if (typeof asin !== "string") return null;
  const trimmed = asin.trim().toUpperCase();
  return /^[A-Z0-9]{10}$/.test(trimmed) ? trimmed : null;
}

/**
 * Reads every product of a PartnerBoost list. A product that does not match the
 * format is never dropped silently: it comes back in "unreadable" with the reason,
 * so nobody mistakes it for a product PartnerBoost did not send.
 */
export function readProductList(list: readonly unknown[]): {
  products: AmazonProduct[];
  unreadable: UnreadableProduct[];
} {
  const products: AmazonProduct[] = [];
  const unreadable: UnreadableProduct[] = [];

  for (const item of list) {
    const raw = RawProductSchema.safeParse(item);
    if (raw.success) {
      products.push(mapProduct(raw.data));
    } else {
      unreadable.push({
        asin: asinOf(item),
        problem: describeProblem(raw.error.issues),
      });
    }
  }

  return { products, unreadable };
}
