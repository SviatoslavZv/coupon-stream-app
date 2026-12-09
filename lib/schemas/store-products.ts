// lib/schemas/store-products.ts

import { z } from "zod";
import {
  emptyToNull,
  flattenSearchParams,
  blankToUndefined,
  type RawSearchParams,
  httpsUrl,
  optionalHttpsUrl,
  optionalText,
  requiredText,
} from "@/lib/schemas/common";

export const StoreProductSchema = z
  .object({
    storeId: z.uuid("Choose a store."),
    productUrl: httpsUrl("Product URL must start with https://"),
    title: requiredText("Title is required."),
    // Any text here; the database accepts only names from the brands table (foreign key)
    brand: optionalText,
    imageUrl: optionalHttpsUrl("Image URL must start with https://"),
    guideId: z.preprocess(emptyToNull, z.uuid().nullable()),
    comment: optionalText,
  })
  .refine((input) => input.guideId === null || input.comment !== null, {
    message: "Write a comment for the guide.",
    path: ["comment"],
  });

export type StoreProductInput = z.infer<typeof StoreProductSchema>;

export const StoreProductLookupSchema = z.object({
  storeId: z.uuid("Choose a store first."),
  productUrl: httpsUrl("Paste a product URL that starts with https://"),
});

/**
 * Address parameters that open "Add from store" or a sale coupon already filled in:
 * ?store=<id>&url=<product page>&title=…&image=…&brand=…&price=…&was=…&currency=…
 */
export const STORE_PRODUCT_PREFILL_PARAMS = {
  store: "store",
  url: "url",
  title: "title",
  image: "image",
  brand: "brand",
  /** Current price, in dollars */
  price: "price",
  /** Price before the discount (Shopify compare_at_price or the list price), in dollars */
  was: "was",
  /** Currency the page showed the prices in: prices are used only when it is USD */
  currency: "currency",
} as const;

const PREFILL_TITLE_MAX_LENGTH = 300;
const PREFILL_BRAND_MAX_LENGTH = 100;
const PREFILL_PRICE_MAX = 100_000;

/** A price from the address: a positive number of dollars, anything else is ignored */
const prefillPrice = z.coerce
  .number()
  .positive()
  .max(PREFILL_PRICE_MAX)
  .optional()
  .catch(undefined);

// Title and image come from the bookmarklet, which reads them in your own browser
const StoreProductPrefillSchema = z.object({
  [STORE_PRODUCT_PREFILL_PARAMS.store]: z.uuid().optional().catch(undefined),
  // http is accepted here only to show an honest message; resolveQuickAdd upgrades the address to https
  [STORE_PRODUCT_PREFILL_PARAMS.url]: z
    .url({ protocol: /^https?$/ })
    .optional()
    .catch(undefined),
  [STORE_PRODUCT_PREFILL_PARAMS.title]: z
    .preprocess(
      blankToUndefined,
      z.string().trim().max(PREFILL_TITLE_MAX_LENGTH).optional(),
    )
    .catch(undefined),
  [STORE_PRODUCT_PREFILL_PARAMS.image]: z
    .url({ protocol: /^https$/ })
    .optional()
    .catch(undefined),
  [STORE_PRODUCT_PREFILL_PARAMS.brand]: z
    .preprocess(
      blankToUndefined,
      z.string().trim().max(PREFILL_BRAND_MAX_LENGTH).optional(),
    )
    .catch(undefined),
  [STORE_PRODUCT_PREFILL_PARAMS.price]: prefillPrice,
  [STORE_PRODUCT_PREFILL_PARAMS.was]: prefillPrice,
  [STORE_PRODUCT_PREFILL_PARAMS.currency]: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .optional()
    .catch(undefined),
});

export type StoreProductPrefill = z.infer<typeof StoreProductPrefillSchema>;

export function parseStoreProductPrefill(
  raw: RawSearchParams,
): StoreProductPrefill {
  return StoreProductPrefillSchema.parse(flattenSearchParams(raw));
}
