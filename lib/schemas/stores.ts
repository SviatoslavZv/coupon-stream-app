// lib/schemas/stores.ts

import { z } from "zod";
import {
  emptyToNull,
  httpsUrl,
  optionalHttpsUrl,
  requiredText,
  SLUG_PATTERN,
} from "@/lib/schemas/common";

/** Largest banner side we accept, in pixels: anything bigger is a measuring mistake. */
const MAX_BANNER_SIDE = 10_000;

/** A banner side measured by the form preview; empty when the preview has not loaded. */
const bannerSide = z.preprocess((value) => {
  const blank = emptyToNull(value);
  return blank === null ? null : Number(blank);
}, z.number().int().positive().max(MAX_BANNER_SIDE).nullable());

export const StoreSchema = z.object({
  name: requiredText("Name is required."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      SLUG_PATTERN,
      "Slug can contain only latin letters, digits and single hyphens.",
    ),
  // Required: stores.logo_url is NOT NULL in the database
  logoUrl: httpsUrl("Logo URL is required and must start with https://"),
  affiliateLink: optionalHttpsUrl("Affiliate link must start with https://"),
  websiteUrl: optionalHttpsUrl("Website URL must start with https://"),
  bannerUrl: optionalHttpsUrl("Banner URL must start with https://"),
  bannerLink: optionalHttpsUrl("Banner link must start with https://"),
  bannerWidth: bannerSide,
  bannerHeight: bannerSide,
});

export type StoreInput = z.infer<typeof StoreSchema>;
