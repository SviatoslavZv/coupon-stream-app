// lib/admin-coupons.ts

// Coupon reads for the admin: logged-in only (requireAdmin), never cached.
// The public coupon queries live in lib/coupons.ts.

import "server-only";
import { requireAdmin } from "@/lib/auth";
import { toCouponType } from "@/lib/constants/coupons";
import type { Coupon } from "@/types";
import { directCheckLink, type CheckLink } from "@/lib/check-link";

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
