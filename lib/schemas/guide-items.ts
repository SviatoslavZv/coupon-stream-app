// lib/schemas/guide-items.ts

import { z } from "zod";
import {
  GUIDE_ITEM_MOVE_DIRECTIONS,
  GUIDE_ITEM_SOURCES,
} from "@/lib/constants/guides";
import {
  emptyToNull,
  httpsUrl,
  optionalHttpsUrl,
  productTitle,
  requiredText,
} from "@/lib/schemas/common";
import { MAX_PRODUCT_URLS } from "@/lib/product-urls";

const comment = requiredText("Comment is required").transform((value) =>
  value.replace(/\r\n?/g, "\n"),
);

export const AddGuideItemSchema = z.object({
  guideId: z.uuid("Guide not found"),
  source: z.enum(GUIDE_ITEM_SOURCES, "Choose an item type"),
  itemId: z.uuid("Choose a link or coupon"),
  comment,
});

export const UpdateGuideItemSchema = z.object({
  id: z.uuid("Item not found"),
  comment,
});

export const MoveGuideItemSchema = z.object({
  id: z.uuid("Item not found"),
  direction: z.enum(GUIDE_ITEM_MOVE_DIRECTIONS),
});

export const MoveGuideItemToSchema = z.object({
  id: z.uuid("Item not found"),
  position: z.coerce
    .number("Enter a position")
    .int("Enter a whole number")
    .min(1, "Enter a position of 1 or more"),
});

/** One product of the "Add products from links" list, as the admin checked it */
const BulkProductSchema = z.object({
  storeId: z.uuid("Store not found"),
  productUrl: httpsUrl("Product URL must start with https://"),
  title: productTitle("Every product needs a title"),
  imageUrl: optionalHttpsUrl("Image URL must start with https://"),
  comment,
});

export const AddProductLinksSchema = z.object({
  guideId: z.uuid("Guide not found"),
  // Where the first product goes, 1 = first; empty = at the end
  position: z.preprocess(
    emptyToNull,
    z.coerce.number().int().min(1).nullable(),
  ),
  // The list travels as JSON in one hidden field
  items: z
    .string()
    .transform((text, context) => {
      try {
        const value: unknown = JSON.parse(text);
        return value;
      } catch {
        context.addIssue({ code: "custom", message: "The list is damaged." });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(BulkProductSchema)
        .min(1, "Add at least one product")
        .max(MAX_PRODUCT_URLS),
    ),
});
