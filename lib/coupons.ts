// lib/coupons.ts

import { getPublicClient } from "@/lib/supabase/public";
import { cache } from "react";
import { CATEGORIES, taxonomyLabel } from "@/lib/constants/taxonomy";
import { toCouponType, type CouponType } from "@/lib/constants/coupons";
import { todayUtc } from "@/lib/utils";
import { CACHE_TAGS, cachedShared } from "@/lib/data-cache";
import {
  compareRankedCoupons,
  type RankedCouponOrder,
} from "@/lib/discount-rank";
import { buildShowcase, type Showcase } from "@/lib/showcase";
import {
  splitStoreCoupons,
  type DatedCoupon,
  type StoreCoupons,
} from "@/lib/store-coupons";
import type { Store } from "@/types";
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
  | "created_at"
  | "updated_at"
>;

function mapCoupon(row: CouponRow): DatedCoupon {
  return {
    id: row.id,
    type: toCouponType(row.type),
    discountLabel: row.discount_label,
    title: row.title,
    code: row.code ?? undefined,
    description: row.description,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    lastVerifiedAt: row.last_verified_at,
    imageUrl: row.image_url,
    changedAt: row.updated_at ?? row.created_at,
  };
}

/**
 * PostgREST filter for "started": no start date, or a start not after today.
 * Together with expires_at >= today this is lib/utils.ts isCouponLive, in SQL.
 */
function startedBy(today: string): string {
  return `starts_at.is.null,starts_at.lte.${today}`;
}

/** A store page's data: the store and its coupons, split into live and recently expired */
export interface StorePageData extends StoreCoupons {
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
}

// cache(): generateMetadata and the page ask for the same store in one request.
// No data cache: only this store's page uses the result, and the page itself is
// cached until the store changes (lib/revalidate.ts).
export const getStoreWithCoupons = cache(
  async (slug: string): Promise<StorePageData | null> => {
    const supabase = getPublicClient();

    const { data, error } = await supabase
      .from("stores")
      .select(
        "slug, name, logo_url, banner_url, banner_link, banner_width, banner_height, about, faq, coupons(id, type, discount_label, title, code, description, starts_at, expires_at, last_verified_at, image_url, created_at, updated_at)",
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
      ...splitStoreCoupons(data.coupons.map(mapCoupon)),
    };
  },
);

/** A coupon row as the store-page order needs it (category and brand pages rank the same way) */
function rowOrder(row: {
  discount_label: string;
  type: string;
  expires_at: string;
  last_verified_at: string | null;
}): RankedCouponOrder {
  return {
    discountLabel: row.discount_label,
    type: row.type,
    expiresAt: row.expires_at,
    lastVerifiedAt: row.last_verified_at,
  };
}

/** Ranked best first by the store-page steps (lib/discount-rank.ts couponTier) */
function rankRows<
  Row extends {
    discount_label: string;
    type: string;
    expires_at: string;
    last_verified_at: string | null;
  },
>(rows: Row[]): Row[] {
  const now = new Date();
  return rows.sort((a, b) =>
    compareRankedCoupons(rowOrder(a), rowOrder(b), now),
  );
}

export interface CategoryCoupon {
  id: string;
  type: CouponType;
  discountLabel: string;
  title: string;
  storeName: string;
  storeSlug: string;
  storeLogoUrl: string | null;
  /** When we last checked it by hand; null when never */
  lastVerifiedAt: string | null;
  subcategory: string | null;
  gender: string | null;
  brand: string | null;
  brandSlug: string | null;
}

/**
 * A category's showcase (lib/showcase.ts): the best few offers of its best
 * stores, ranked like the store page, plus its stores by offer count. One
 * query per category: the page filters the kept offers in memory
 * (filterCategoryCoupons), so a filter click does not ask the database again.
 */
export const getCouponsByCategory = cache(
  async (category: string): Promise<Showcase<CategoryCoupon>> => {
    const today = todayUtc();
    const { data, error } = await getPublicClient()
      .from("coupons")
      .select(
        "id, type, discount_label, title, subcategory, gender, brand, expires_at, last_verified_at, stores(name, slug, logo_url), brands(slug)",
      )
      .eq("category", category.toLowerCase())
      .gte("expires_at", today)
      .or(startedBy(today));

    if (error) {
      throw new Error(`Failed to fetch category coupons: ${error.message}`);
    }

    return buildShowcase(
      rankRows(data).map((row) => ({
        id: row.id,
        type: toCouponType(row.type),
        discountLabel: row.discount_label,
        title: row.title,
        storeName: row.stores?.name ?? "Unknown store",
        storeSlug: row.stores?.slug ?? "",
        storeLogoUrl: row.stores?.logo_url ?? null,
        lastVerifiedAt: row.last_verified_at,
        subcategory: row.subcategory,
        gender: row.gender,
        brand: row.brand,
        // coupons.brand points at brands.label, so the brand page address comes with the coupon
        brandSlug: row.brands?.slug ?? null,
      })),
    );
  },
);

export interface FilterOption {
  /** What goes into the address: a slug ("sneakers-athletic") or a brand name */
  value: string;
  /** What the button says: "Sneakers & Athletic" */
  label: string;
  /** Stores with an offer of this value */
  count: number;
}

/**
 * For each value, how many stores have an offer with it, most common first;
 * empty values are skipped. Stores, not offers: the page shows one card per
 * store, so the button count matches the cards it brings up.
 * Slugs get their readable name from the taxonomy; brand names are readable already.
 */
function countOptions(
  items: readonly { value: string | null; storeSlug: string }[],
): FilterOption[] {
  const stores = new Map<string, Set<string>>();
  for (const { value, storeSlug } of items) {
    if (!value) continue;
    const set = stores.get(value) ?? new Set<string>();
    set.add(storeSlug);
    stores.set(value, set);
  }
  return [...stores.entries()]
    .map(([value, set]) => ({
      value,
      label: taxonomyLabel(value),
      count: set.size,
    }))
    .sort((a, b) => b.count - a.count);
}

export function extractFilterOptions(coupons: readonly CategoryCoupon[]) {
  const by = (pick: (coupon: CategoryCoupon) => string | null) =>
    countOptions(
      coupons.map((coupon) => ({
        value: pick(coupon),
        storeSlug: coupon.storeSlug,
      })),
    );
  return {
    subcategories: by((coupon) => coupon.subcategory),
    genders: by((coupon) => coupon.gender),
    brands: by((coupon) => coupon.brand),
  };
}

export interface BrandCoupon {
  id: string;
  type: CouponType;
  discountLabel: string;
  title: string;
  storeName: string;
  storeSlug: string;
  storeLogoUrl: string | null;
  /** When we last checked it by hand; null when never */
  lastVerifiedAt: string | null;
  category: string | null;
}

/** A brand's showcase (lib/showcase.ts), ranked like the store page; the page filters by category in memory */
export const getCouponsByBrand = cache(
  async (brand: string): Promise<Showcase<BrandCoupon>> => {
    const today = todayUtc();
    const { data, error } = await getPublicClient()
      .from("coupons")
      .select(
        "id, type, discount_label, title, category, expires_at, last_verified_at, stores(name, slug, logo_url)",
      )
      .eq("brand", brand)
      .gte("expires_at", today)
      .or(startedBy(today));

    if (error) {
      throw new Error(`Failed to fetch brand coupons: ${error.message}`);
    }

    return buildShowcase(
      rankRows(data).map((row) => ({
        id: row.id,
        type: toCouponType(row.type),
        discountLabel: row.discount_label,
        title: row.title,
        storeName: row.stores?.name ?? "Unknown store",
        storeSlug: row.stores?.slug ?? "",
        storeLogoUrl: row.stores?.logo_url ?? null,
        lastVerifiedAt: row.last_verified_at,
        category: row.category,
      })),
    );
  },
);

export function extractCategoryOptions(
  coupons: readonly { category: string | null; storeSlug: string }[],
): FilterOption[] {
  return countOptions(
    coupons.map((coupon) => ({
      value: coupon.category,
      storeSlug: coupon.storeSlug,
    })),
  );
}

export interface BrandSummary {
  slug: string;
  label: string;
  count: number;
  lastModified?: string;
}

/** Brands with live offers, A to Z, counted by the database (brand_summaries) */
export const getBrandsWithCoupons = cachedShared(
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
  [CACHE_TAGS.offerSummaries],
);

export interface CategorySummary {
  slug: string;
  label: string;
  count: number;
  lastModified?: string;
}

/** Categories with live offers, in taxonomy order, counted by the database (category_summaries) */
export const getCategoriesWithCoupons = cachedShared(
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
  [CACHE_TAGS.offerSummaries],
);
