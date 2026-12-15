// lib/coupons.ts

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cache } from "react";
import { CATEGORIES } from "@/lib/constants/taxonomy";
import { getBrands } from "@/lib/brands";
import { toCouponType } from "@/lib/constants/coupons";
import {
  couponChangedAt,
  isCouponLive,
  isCouponStarted,
  laterDate,
} from "@/lib/utils";
import { compareCoupons, type CouponOrder } from "@/lib/discount-rank";
import type { Store, Coupon } from "@/types";
import type { Tables } from "@/types/supabase";
import { directCheckLink, type CheckLink } from "@/lib/check-link";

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
  | "affiliate_link"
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
    affiliateLink: row.affiliate_link,
    imageUrl: row.image_url,
  };
}

type DatedCouponRow = {
  starts_at: string | null;
  expires_at: string;
  updated_at: string | null;
  created_at: string | null;
};

/**
 * Live coupons grouped by one field (brand, category): how many, and when the
 * group last changed (an edit or a coupon going live), for the sitemap.
 */
function summarizeLiveCoupons<Row extends DatedCouponRow>(
  rows: readonly Row[],
  keyOf: (row: Row) => string | null,
): Map<string, { count: number; lastModified?: string }> {
  const summary = new Map<string, { count: number; lastModified?: string }>();

  for (const row of rows) {
    const key = keyOf(row);
    if (!key || !isCouponLive(row.starts_at, row.expires_at)) continue;

    const existing = summary.get(key);
    summary.set(key, {
      count: (existing?.count ?? 0) + 1,
      lastModified: laterDate(existing?.lastModified, couponChangedAt(row)),
    });
  }

  return summary;
}

// cache(): generateMetadata and the page ask for the same store, the database is asked once
export const getStoreWithCoupons = cache(
  async (
    slug: string,
  ): Promise<{
    store: Pick<
      Store,
      "slug" | "name" | "logoUrl" | "bannerUrl" | "bannerLink"
    >;
    coupons: Coupon[];
  } | null> => {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("stores")
      .select(
        "slug, name, logo_url, banner_url, banner_link, coupons(id, type, discount_label, title, code, description, starts_at, expires_at, last_verified_at, affiliate_link, image_url)",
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
      },
      // A coupon added ahead of its start stays off the page until that day
      coupons: data.coupons
        .filter((coupon) => isCouponStarted(coupon.starts_at))
        .map(mapCoupon)
        .sort(compareCoupons),
    };
  },
);

export interface AdminCouponRow {
  id: string;
  type: Coupon["type"];
  discountLabel: string;
  title: string;
  code?: string;
  description: string;
  /** Null: live since it was added. A date: hidden from visitors until then. */
  startsAt: string | null;
  expiresAt: string;
  storeId: string;
  storeName: string;
  /** For the list's photo column and the "no photo" filter */
  imageUrl: string | null;
  /** For the "no category" filter */
  category: string | null;
  /** The offer on the store's own site, for checking it by eye. */
  checkLink: CheckLink | null;
}

export async function getAllCouponsForAdmin(): Promise<AdminCouponRow[]> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("coupons")
    .select(
      "id, type, discount_label, title, code, description, starts_at, expires_at, store_id, image_url, category, affiliate_link, asin, stores(name, website_url)",
    )
    .order("expires_at");

  if (error) {
    throw new Error(`Failed to fetch coupons: ${error.message}`);
  }

  return data.map((row) => ({
    id: row.id,
    type: toCouponType(row.type),
    discountLabel: row.discount_label,
    title: row.title,
    code: row.code ?? undefined,
    description: row.description,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    storeId: row.store_id,
    storeName: row.stores?.name ?? "Unknown store",
    imageUrl: row.image_url,
    category: row.category,
    checkLink: directCheckLink(row.affiliate_link, row.asin, row.stores),
  }));
}

export async function getCouponById(id: string) {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("coupons")
    .select(
      "id, store_id, type, discount_label, title, code, description, starts_at, expires_at, category, subcategory, gender, brand, affiliate_link, image_url, asin, stores(name, website_url)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch coupon: ${error.message}`);
  }

  return data;
}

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
  discountLabel: string;
  title: string;
  storeName: string;
  storeSlug: string;
  subcategory: string | null;
  gender: string | null;
  brand: string | null;
  brandSlug: string | null;
}

export const getCouponsByCategory = cache(
  async (
    category: string,
    filters: { subcategory?: string; gender?: string; brand?: string },
  ): Promise<CategoryCoupon[]> => {
    const supabase = await createClient();

    let query = supabase
      .from("coupons")
      .select(
        "id, type, discount_label, title, subcategory, gender, brand, starts_at, expires_at, stores(name, slug), brands(slug)",
      )
      .eq("category", category.toLowerCase());

    if (filters.subcategory) {
      query = query.eq("subcategory", filters.subcategory);
    }
    if (filters.gender) {
      query = query.eq("gender", filters.gender);
    }
    if (filters.brand) {
      query = query.eq("brand", filters.brand);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch category coupons: ${error.message}`);
    }

    return data
      .filter((row) => isCouponLive(row.starts_at, row.expires_at))
      .sort((a, b) => compareCoupons(rowOrder(a), rowOrder(b)))
      .map((row) => ({
        id: row.id,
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
);

export interface FilterOption {
  value: string;
  count: number;
}

/** Counts how many coupons have each value, most common first; empty values are skipped. */
function countOptions(values: readonly (string | null)[]): FilterOption[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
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
  discountLabel: string;
  title: string;
  storeName: string;
  storeSlug: string;
  category: string | null;
}

export const getCouponsByBrand = cache(
  async (
    brand: string,
    filters: { category?: string },
  ): Promise<BrandCoupon[]> => {
    const supabase = await createClient();

    let query = supabase
      .from("coupons")
      .select(
        "id, type, discount_label, title, category, starts_at, expires_at, stores(name, slug)",
      )
      .eq("brand", brand);

    if (filters.category) {
      query = query.eq("category", filters.category);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch brand coupons: ${error.message}`);
    }

    return data
      .filter((row) => isCouponLive(row.starts_at, row.expires_at))
      .sort((a, b) => compareCoupons(rowOrder(a), rowOrder(b)))
      .map((row) => ({
        id: row.id,
        discountLabel: row.discount_label,
        title: row.title,
        storeName: row.stores?.name ?? "Unknown store",
        storeSlug: row.stores?.slug ?? "",
        category: row.category,
      }));
  },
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

export async function getBrandsWithCoupons(): Promise<BrandSummary[]> {
  const supabase = await createClient();

  const [{ data, error }, brands] = await Promise.all([
    supabase
      .from("coupons")
      .select("brand, starts_at, expires_at, updated_at, created_at")
      .not("brand", "is", null),
    getBrands(),
  ]);

  if (error) {
    throw new Error(`Failed to fetch brands: ${error.message}`);
  }

  const brandMeta = summarizeLiveCoupons(data, (row) => row.brand);

  return brands
    .filter((b) => brandMeta.has(b.label))
    .map((b) => ({
      slug: b.slug,
      label: b.label,
      count: brandMeta.get(b.label)?.count ?? 0,
      lastModified: brandMeta.get(b.label)?.lastModified,
    }));
}

export interface CategorySummary {
  slug: string;
  label: string;
  count: number;
  lastModified?: string;
}

export async function getCategoriesWithCoupons(): Promise<CategorySummary[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("coupons")
    .select("category, starts_at, expires_at, updated_at, created_at")
    .not("category", "is", null);

  if (error) {
    throw new Error(`Failed to fetch categories: ${error.message}`);
  }

  const categoryMeta = summarizeLiveCoupons(data, (row) => row.category);

  return CATEGORIES.filter((c) => categoryMeta.has(c.slug)).map((c) => ({
    slug: c.slug,
    label: c.label,
    count: categoryMeta.get(c.slug)?.count ?? 0,
    lastModified: categoryMeta.get(c.slug)?.lastModified,
  }));
}
