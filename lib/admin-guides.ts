// lib/admin-guides.ts

// Guide reads for the admin: the list, the edit form and the items with their check details.
// The public guide queries live in lib/guides.ts.

import "server-only";
import { requireAdmin } from "@/lib/auth";
import {
  isHiddenByCheck,
  toShopLinkCheckStatus,
} from "@/lib/constants/shop-links";
import { formatShortDate, isCouponExpired, isCouponStarted } from "@/lib/utils";
import { directCheckLink, type CheckLink } from "@/lib/check-link";
import type { Tables } from "@/types/supabase";
import type { FaqItem } from "@/lib/constants/faq";
import { readStoredFaq } from "@/lib/schemas/faq";

export interface AdminGuideRow {
  id: string;
  slug: string;
  title: string;
  isPublished: boolean;
  itemCount: number;
  updatedAt: string;
}

export async function getGuidesForAdmin(): Promise<AdminGuideRow[]> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("guides")
    .select("id, slug, title, is_published, updated_at, guide_items(count)")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch guides: ${error.message}`);
  }

  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    isPublished: row.is_published,
    itemCount: row.guide_items[0]?.count ?? 0,
    updatedAt: row.updated_at,
  }));
}

export interface GuideFormValues {
  id: string;
  title: string;
  slug: string;
  intro: string;
  metaDescription: string | null;
  category: string | null;
  gender: string | null;
  eventSlug: string | null;
  howToChoose: string | null;
  faq: FaqItem[];
  isPublished: boolean;
}

export async function getGuideForEdit(
  id: string,
): Promise<GuideFormValues | null> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("guides")
    .select(
      "id, title, slug, intro, meta_description, category, gender, event_slug, how_to_choose, faq, is_published",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch guide: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    title: data.title,
    slug: data.slug,
    intro: data.intro,
    metaDescription: data.meta_description,
    category: data.category,
    gender: data.gender,
    eventSlug: data.event_slug,
    howToChoose: data.how_to_choose,
    faq: readStoredFaq(data.faq),
    isPublished: data.is_published,
  };
}

export type AdminDetailTone = "success" | "warning" | "danger";

interface AdminItemDetail {
  text: string;
  tone: AdminDetailTone;
}

export interface AdminGuideItem {
  id: string;
  sortOrder: number;
  comment: string;
  source: "shop_link" | "coupon";
  targetId: string | null;
  title: string;
  storeName: string;
  detail: AdminItemDetail | null;
  checkLinks: CheckLink[];
  isVisible: boolean;
  hasImage: boolean;
}

// Row types of the admin guide items query

type AdminStoreRef = Pick<Tables<"stores">, "name" | "slug" | "website_url">;

type AdminShopLinkDbRow = Pick<
  Tables<"shop_links">,
  | "id"
  | "title"
  | "url"
  | "asin"
  | "is_active"
  | "check_status"
  | "last_checked_at"
  | "image_url"
> & { stores: AdminStoreRef | null };

type AdminCouponDbRow = Pick<
  Tables<"coupons">,
  | "id"
  | "title"
  | "discount_label"
  | "starts_at"
  | "expires_at"
  | "affiliate_link"
  | "asin"
  | "image_url"
> & { stores: AdminStoreRef | null };

type AdminGuideItemDbRow = Pick<
  Tables<"guide_items">,
  "id" | "sort_order" | "comment"
> & {
  shop_links: AdminShopLinkDbRow | null;
  coupons: AdminCouponDbRow | null;
};

function shopLinkDetail(
  link: AdminShopLinkDbRow,
  storeName: string,
): AdminItemDetail | null {
  if (!link.is_active) {
    return { text: "Hidden link — not shown on the site", tone: "danger" };
  }

  const checked = link.last_checked_at
    ? formatShortDate(link.last_checked_at)
    : null;
  const checkedNote = checked ? ` (checked ${checked})` : "";

  switch (link.check_status) {
    case "out_of_stock":
      return {
        text: `Out of stock at ${storeName}${checkedNote} — hidden on the site`,
        tone: "danger",
      };
    case "no_commission":
      return {
        text: `No commission${checkedNote} — hidden on the site`,
        tone: "danger",
      };
    case "not_found":
      return {
        text: checked
          ? `Not returned by PartnerBoost — last confirmed ${checked}. Check the product page.`
          : "Not returned by PartnerBoost. Check the product page.",
        tone: "warning",
      };
    case "ok":
      return checked ? { text: `✓ Checked ${checked}`, tone: "success" } : null;
    default:
      return null;
  }
}

function mapAdminGuideItem(row: AdminGuideItemDbRow): AdminGuideItem {
  const base = { id: row.id, sortOrder: row.sort_order, comment: row.comment };

  const link = row.shop_links;
  if (link) {
    const storeName = link.stores?.name ?? "Unknown store";
    const direct = directCheckLink(link.url, link.asin, link.stores);
    return {
      ...base,
      source: "shop_link",
      targetId: link.id,
      title: link.title,
      storeName,
      detail: shopLinkDetail(link, storeName),
      checkLinks: direct ? [direct] : [],
      isVisible:
        link.is_active &&
        !isHiddenByCheck(toShopLinkCheckStatus(link.check_status)),
      hasImage: Boolean(link.image_url),
    };
  }

  const coupon = row.coupons;
  const isExpired = isCouponExpired(coupon?.expires_at);
  const isScheduled = Boolean(coupon) && !isCouponStarted(coupon?.starts_at);
  const checkLinks: CheckLink[] = [];
  if (coupon?.stores) {
    checkLinks.push({
      href: `/store/${coupon.stores.slug}#coupon-${coupon.id}`,
      label: "View on store page ↗",
    });
  }
  const direct = coupon
    ? directCheckLink(coupon.affiliate_link, coupon.asin, coupon.stores)
    : null;
  if (direct) {
    checkLinks.push(direct);
  }

  return {
    ...base,
    source: "coupon",
    targetId: coupon?.id ?? null,
    title: coupon
      ? `${coupon.discount_label} · ${coupon.title}`
      : "Missing coupon",
    storeName: coupon?.stores?.name ?? "Unknown store",
    detail: isExpired
      ? { text: "Expired coupon — not shown on the site", tone: "danger" }
      : isScheduled
        ? {
            text: `Starts ${formatShortDate(coupon?.starts_at ?? "")} — shown on the site from that day`,
            tone: "warning",
          }
        : null,
    checkLinks,
    isVisible: Boolean(coupon) && !isExpired && !isScheduled,
    hasImage: Boolean(coupon?.image_url),
  };
}

const ADMIN_STORE_SELECT = "stores(name, slug, website_url)";

const ADMIN_GUIDE_ITEMS_SELECT = `id, sort_order, comment,
       shop_links(id, title, url, asin, is_active, check_status, last_checked_at, image_url, ${ADMIN_STORE_SELECT}),
       coupons(id, title, discount_label, starts_at, expires_at, affiliate_link, asin, image_url, ${ADMIN_STORE_SELECT})` as const;
export async function getGuideItemsForAdmin(
  guideId: string,
): Promise<AdminGuideItem[]> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("guide_items")
    .select(ADMIN_GUIDE_ITEMS_SELECT)
    .eq("guide_id", guideId)
    // Equal numbers are ordered by id, as on the site and in move_guide_item
    .order("sort_order")
    .order("id");

  if (error) {
    throw new Error(`Failed to fetch guide items: ${error.message}`);
  }

  return data.map(mapAdminGuideItem);
}
