// lib/coupons.ts

import { getPublicClient } from "@/lib/supabase/public";
import { cache } from "react";
import { CATEGORIES, taxonomyLabel } from "@/lib/constants/taxonomy";
import { toCouponType, type CouponType } from "@/lib/constants/coupons";
import { isCouponStarted, todayUtc } from "@/lib/utils";
import {
  CACHE_TAGS,
  brandTag,
  cachedDaily,
  categoryTag,
  storeTag,
} from "@/lib/data-cache";
import { compareCoupons, type CouponOrder } from "@/lib/discount-rank";
import type { Store, Coupon } from "@/types";
import type { Tables } from "@/types/supabase";
import type { FaqItem } from "@/lib/constants/faq";
import { readStoredFaq } from "@/lib/schemas/faq";

/** The coupon columns the store page selects. */
type CouponRow = Pick<
  Tables<"coupons">,
  | "id"
  | "type"
  | "discount_label"
  | "title"
  | "code"
  | "description"
  | "starts_at"
  | "expires_at"
  | "last_verified_at"
  | "image_url"
>;

function mapCoupon(row: CouponRow): Coupon {
  return {
    id: row.id,
    type: toCouponType(row.type),
    discountLabel: row.discount_label,
    title: row.title,
    code: row.code ?? undefined,
    description: row.description,
    expiresAt: row.expires_at,
    lastVerifiedAt: row.last_verified_at,
    imageUrl: row.image_url,
  };
}

/**
 * PostgREST filter for "started": no start date, or a start not after today.
 * Together with expires_at >= today this is lib/utils.ts isCouponLive, in SQL.
 */
function startedBy(today: string): string {
  return `starts_at.is.null,starts_at.lte.${today}`;
}

// cache(): generateMetadata and the page ask for the same store in one request;
// cachedDaily: every page and function shares the result until the store changes
export const getStoreWithCoupons = cache(
  cachedDaily(
    "store-page",
    async (
      slug: string,
    ): Promise<{
      store: Pick<
        Store,
        | "slug"
        | "name"
        | "logoUrl"
        | "bannerUrl"
        | "bannerLink"
        | "bannerWidth"
        | "bannerHeight"
      > & {
        /** Plain text (lib/plain-text.ts) for "About <Store>"; null when not written */
        about: string | null;
        /** Questions written for this store, shown before the shared ones */
        faq: FaqItem[];
      };
      coupons: Coupon[];
    } | null> => {
      const supabase = getPublicClient();

      const { data, error } = await supabase
        .from("stores")
        .select(
          "slug, name, logo_url, banner_url, banner_link, banner_width, banner_height, about, faq, coupons(id, type, discount_label, title, code, description, starts_at, expires_at, last_verified_at, image_url)",
        )
        .eq("slug", slug.toLowerCase())
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to fetch store: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        store: {
          slug: data.slug,
          name: data.name,
          logoUrl: data.logo_url,
          bannerUrl: data.banner_url,
          bannerLink: data.banner_link,
          bannerWidth: data.banner_width,
          bannerHeight: data.banner_height,
          about: data.about,
          faq: readStoredFaq(data.faq),
        },
        // A coupon added ahead of its start stays off the page until that day
        coupons: data.coupons
          .filter((coupon) => isCouponStarted(coupon.starts_at))
          .map(mapCoupon)
          .sort(compareCoupons),
      };
    },
    (slug) => [CACHE_TAGS.stores, storeTag(slug)],
  ),
);

/** A coupon row as the list order needs it (category and brand pages) */
function rowOrder(row: {
  discount_label: string;
  type: string;
  expires_at: string;
}): CouponOrder {
  return {
    discountLabel: row.discount_label,
    type: row.type,
    expiresAt: row.expires_at,
  };
}

export interface CategoryCoupon {
  id: string;
  type: CouponType;
  discountLabel: string;
  title: string;
  storeName: string;
  storeSlug: string;
  subcategory: string | null;
  gender: string | null;
  brand: string | null;
  brandSlug: string | null;
}

/**
 * Every live coupon of a category, best first. One query per category: the
 * page filters this list in memory (filterCategoryCoupons), so a filter click
 * does not ask the database again.
 */
export const getCouponsByCategory = cache(
  cachedDaily(
    "category-coupons",
    async (category: string): Promise<CategoryCoupon[]> => {
      const today = todayUtc();
      const { data, error } = await getPublicClient()
        .from("coupons")
        .select(
          "id, type, discount_label, title, subcategory, gender, brand, expires_at, stores(name, slug), brands(slug)",
        )
        .eq("category", category.toLowerCase())
        .gte("expires_at", today)
        .or(startedBy(today));

      if (error) {
        throw new Error(`Failed to fetch category coupons: ${error.message}`);
      }

      return data
        .sort((a, b) => compareCoupons(rowOrder(a), rowOrder(b)))
        .map((row) => ({
          id: row.id,
          type: toCouponType(row.type),
          discountLabel: row.discount_label,
          title: row.title,
          storeName: row.stores?.name ?? "Unknown store",
          storeSlug: row.stores?.slug ?? "",
          subcategory: row.subcategory,
          gender: row.gender,
          brand: row.brand,
          // coupons.brand points at brands.label, so the brand page address comes with the coupon
          brandSlug: row.brands?.slug ?? null,
        }));
    },
    (category) => [categoryTag(category)],
  ),
);

export interface FilterOption {
  /** What goes into the address: a slug ("sneakers-athletic") or a brand name */
  value: string;
  /** What the button says: "Sneakers & Athletic" */
  label: string;
  count: number;
}

/**
 * Counts how many coupons have each value, most common first; empty values are skipped.
 * Slugs get their readable name from the taxonomy; brand names are readable already.
 */
function countOptions(values: readonly (string | null)[]): FilterOption[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: taxonomyLabel(value), count }))
    .sort((a, b) => b.count - a.count);
}

export function extractFilterOptions(coupons: CategoryCoupon[]) {
  return {
    subcategories: countOptions(coupons.map((coupon) => coupon.subcategory)),
    genders: countOptions(coupons.map((coupon) => coupon.gender)),
    brands: countOptions(coupons.map((coupon) => coupon.brand)),
  };
}

export interface BrandCoupon {
  id: string;
  type: CouponType;
  discountLabel: string;
  title: string;
  storeName: string;
  storeSlug: string;
  category: string | null;
}

/** Every live coupon of a brand, best first; the page filters by category in memory */
export const getCouponsByBrand = cache(
  cachedDaily(
    "brand-coupons",
    async (brand: string): Promise<BrandCoupon[]> => {
      const today = todayUtc();
      const { data, error } = await getPublicClient()
        .from("coupons")
        .select(
          "id, type, discount_label, title, category, expires_at, stores(name, slug)",
        )
        .eq("brand", brand)
        .gte("expires_at", today)
        .or(startedBy(today));

      if (error) {
        throw new Error(`Failed to fetch brand coupons: ${error.message}`);
      }

      return data
        .sort((a, b) => compareCoupons(rowOrder(a), rowOrder(b)))
        .map((row) => ({
          id: row.id,
          type: toCouponType(row.type),
          discountLabel: row.discount_label,
          title: row.title,
          storeName: row.stores?.name ?? "Unknown store",
          storeSlug: row.stores?.slug ?? "",
          category: row.category,
        }));
    },
    (brand) => [brandTag(brand)],
  ),
);

export function extractCategoryOptions(
  coupons: { category: string | null }[],
): FilterOption[] {
  return countOptions(coupons.map((coupon) => coupon.category));
}

export interface BrandSummary {
  slug: string;
  label: string;
  count: number;
  lastModified?: string;
}

/** Brands with live offers, A to Z, counted by the database (brand_summaries) */
export const getBrandsWithCoupons = cachedDaily(
  "brand-summaries",
  async (): Promise<BrandSummary[]> => {
    const { data, error } = await getPublicClient()
      .rpc("brand_summaries")
      .order("label");

    if (error) {
      throw new Error(`Failed to fetch brands: ${error.message}`);
    }

    return data.map((row) => ({
      slug: row.slug,
      label: row.label,
      count: row.offer_count,
      lastModified: row.last_modified ?? undefined,
    }));
  },
  () => [CACHE_TAGS.offerSummaries],
);

export interface CategorySummary {
  slug: string;
  label: string;
  count: number;
  lastModified?: string;
}

/** Categories with live offers, in taxonomy order, counted by the database (category_summaries) */
export const getCategoriesWithCoupons = cachedDaily(
  "category-summaries",
  async (): Promise<CategorySummary[]> => {
    const { data, error } = await getPublicClient().rpc("category_summaries");

    if (error) {
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }

    const bySlug = new Map(data.map((row) => [row.category, row]));
    return CATEGORIES.flatMap((category) => {
      const row = bySlug.get(category.slug);
      return row
        ? [
            {
              slug: category.slug,
              label: category.label,
              count: row.offer_count,
              lastModified: row.last_modified ?? undefined,
            },
          ]
        : [];
    });
  },
  () => [CACHE_TAGS.offerSummaries],
);
