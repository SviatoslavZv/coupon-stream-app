// lib/partnerboost.ts

import "server-only";
import { z } from "zod";
import { getServerEnv } from "@/lib/server-env";
import {
  PARTNERBOOST_CJ_AID,
  PARTNERBOOST_PORTAL_URL,
} from "@/lib/constants/amazon";

// ── Settings ───────────────────────────────────────────

interface PartnerBoostConfig {
  PARTNERBOOST_API_URL: string;
  PARTNERBOOST_PID: string;
  PARTNERBOOST_CID: string;
}

/** The three settings from lib/server-env.ts; the Amazon import can't work without all of them. */
function getConfig(): PartnerBoostConfig {
  const { PARTNERBOOST_API_URL, PARTNERBOOST_PID, PARTNERBOOST_CID } =
    getServerEnv();
  if (!PARTNERBOOST_API_URL || !PARTNERBOOST_PID || !PARTNERBOOST_CID) {
    throw new Error(
      "PartnerBoost is not configured. Check PARTNERBOOST_* environment variables.",
    );
  }
  return { PARTNERBOOST_API_URL, PARTNERBOOST_PID, PARTNERBOOST_CID };
}

const REQUEST_SOURCE = "cj";
const COUNTRY_CODE = "US";
// The API returns at most 50 products per request
export const MAX_PAGE_SIZE = 50;
// PartnerBoost often takes 10–20 s for subcategory searches, so leave headroom
const REQUEST_TIMEOUT_MS = 35_000;

// Plain-language text for errors that happen before PartnerBoost answers
function describeFetchError(error: unknown): string {
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return `PartnerBoost did not answer in ${REQUEST_TIMEOUT_MS / 1000} seconds. This is on their side: press Search again or narrow the search.`;
  }
  return "Could not reach PartnerBoost (network error). Try again in a minute.";
}

// API filter flags: 1 = "yes", 2 = "any"
const FLAG_YES = 1;
const FLAG_ANY = 2;

// ── API response format ────────────────────────────────

const ResponseSchema = z.object({
  code: z.number(),
  message: z.string(),
  data: z.unknown(),
});

const ProductsDataSchema = z.object({
  list: z.array(z.unknown()),
  has_more: z.boolean(),
  cursor: z.string().nullable(),
});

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

const LinksDataSchema = z.array(
  z.object({
    asin: z.string(),
    link: z.string(),
  }),
);

// ── Types for the rest of the app ──────────────────────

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

export interface AmazonProductSearch {
  brandId?: number;
  category?: string;
  subcategory?: string;
  asins?: string[];
  onlyWithCoupon?: boolean;
  cursor?: string;
  limit?: number;
}

export interface AmazonProductPage {
  products: AmazonProduct[];
  nextCursor: string | null;
  skipped: number;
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

function toHttps(url: string | null | undefined): string | null {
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

// ── API request ────────────────────────────────────────

async function callApi(
  path: string,
  body: Record<string, unknown>,
): Promise<unknown> {
  const config = getConfig();

  const response = await fetch(`${config.PARTNERBOOST_API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Request-Source": REQUEST_SOURCE,
    },
    body: JSON.stringify({
      ...body,
      pid: config.PARTNERBOOST_PID,
      cid: config.PARTNERBOOST_CID,
      country_code: COUNTRY_CODE,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }).catch((error: unknown) => {
    throw new Error(describeFetchError(error));
  });

  if (!response.ok) {
    throw new Error(`PartnerBoost HTTP ${response.status} on ${path}`);
  }

  const parsed = ResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error(`PartnerBoost returned an unexpected response on ${path}`);
  }

  if (parsed.data.code !== 0) {
    throw new Error(`PartnerBoost error on ${path}: ${parsed.data.message}`);
  }

  return parsed.data.data;
}

// ── Public functions ───────────────────────────────────

export async function searchAmazonProducts(
  search: AmazonProductSearch,
): Promise<AmazonProductPage> {
  const data = await callApi("/get_products", {
    cursor: search.cursor ?? "",
    limit: Math.min(search.limit ?? MAX_PAGE_SIZE, MAX_PAGE_SIZE),
    brand_id: search.brandId ?? 0,
    asins: search.asins?.join(",") ?? "",
    category: search.category ?? "",
    subcategory: search.subcategory ?? "",
    is_featured_product: FLAG_ANY,
    is_amazon_choice: FLAG_ANY,
    have_coupon: search.onlyWithCoupon ? FLAG_YES : FLAG_ANY,
    discount_min: 0,
  });

  const page = ProductsDataSchema.safeParse(data);
  if (!page.success) {
    throw new Error("PartnerBoost returned an unexpected product list");
  }

  const products: AmazonProduct[] = [];
  let skipped = 0;

  for (const item of page.data.list) {
    const raw = RawProductSchema.safeParse(item);
    if (raw.success) {
      products.push(mapProduct(raw.data));
    } else {
      skipped++;
    }
  }

  return {
    products,
    nextCursor: page.data.has_more ? page.data.cursor : null,
    skipped,
  };
}

export async function generateAmazonLinks(
  asins: string[],
  sid: string,
): Promise<Map<string, string>> {
  if (asins.length === 0) return new Map();

  const data = await callApi("/generate_product_link", {
    asins: asins.join(","),
    sid,
  });

  const links = LinksDataSchema.safeParse(data);
  if (!links.success) {
    throw new Error("PartnerBoost returned unexpected product links");
  }

  const result = new Map<string, string>();
  for (const { asin, link } of links.data) {
    const secure = toHttps(link);
    if (secure) result.set(asin, secure);
  }
  return result;
}

// Link to the PartnerBoost catalog, where keyword search is available
export function partnerBoostPortalUrl(): string {
  const config = getConfig();
  const params = new URLSearchParams({
    aid: PARTNERBOOST_CJ_AID,
    pid: config.PARTNERBOOST_PID,
    publisherId: config.PARTNERBOOST_CID,
  });
  return `${PARTNERBOOST_PORTAL_URL}?${params.toString()}`;
}
