// lib/guides.ts

import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import { CACHE_TAGS, cachedShared } from "@/lib/data-cache";
import { compareOrder } from "@/lib/guide-order";
import {
  isHiddenByCheck,
  SHOP_LINK_COUPON_FRESH_DAYS,
  toShopLinkCheckStatus,
  toShopLinkKind,
} from "@/lib/constants/shop-links";
import { toCouponType } from "@/lib/constants/coupons";
import { daysSince, isCouponLive } from "@/lib/utils";
import { RELATED_GUIDES_LIMIT } from "@/lib/constants/guides";

import type { Tables } from "@/types/supabase";
import { readStoredFaq } from "@/lib/schemas/faq";
import type {
  Guide,
  GuideItem,
  GuideLinkCoupon,
  GuideStore,
  GuideSummary,
} from "@/types";

// Row types of the public guide query, built from the generated tables so they follow the database

type StoreRef = Pick<Tables<"stores">, "name" | "slug" | "logo_url">;

type ShopLinkRow = Pick<
  Tables<"shop_links">,
  | "id"
  | "kind"
  | "title"
  | "url"
  | "brand"
  | "asin"
  | "image_url"
  | "coupon_percent"
  | "last_checked_at"
  | "check_status"
> & { stores: StoreRef | null };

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
  | "image_url"
> & { stores: StoreRef | null };

type GuideItemRow = Pick<
  Tables<"guide_items">,
  "id" | "sort_order" | "comment"
> & {
  shop_links: ShopLinkRow | null;
  coupons: CouponRow | null;
};

type GuideRow = Pick<
  Tables<"guides">,
  | "id"
  | "slug"
  | "title"
  | "intro"
  | "meta_description"
  | "category"
  | "gender"
  | "event_slug"
  | "how_to_choose"
  | "faq"
  | "published_at"
  | "updated_at"
> & { guide_items: GuideItemRow[] };

const GUIDE_SELECT = `
  id, slug, title, intro, meta_description, category, gender, event_slug,
  how_to_choose, faq, published_at, updated_at,
  guide_items (
    id, sort_order, comment,
    shop_links (
      id, kind, title, url, brand, asin, image_url, coupon_percent, last_checked_at, check_status,
       stores ( name, slug, logo_url )
    ),
    coupons (
      id, type, discount_label, title, code, description, starts_at, expires_at, image_url,
       stores ( name, slug, logo_url )
    )
  )
` as const;

function mapStore(store: StoreRef): GuideStore {
  return { name: store.name, slug: store.slug, logoUrl: store.logo_url };
}

function mapLinkCoupon(link: ShopLinkRow): GuideLinkCoupon | null {
  if (link.coupon_percent === null || link.last_checked_at === null) {
    return null;
  }
  if (daysSince(link.last_checked_at) > SHOP_LINK_COUPON_FRESH_DAYS) {
    return null;
  }
  return { percent: link.coupon_percent, checkedAt: link.last_checked_at };
}

function mapGuideItem(row: GuideItemRow): GuideItem | null {
  const base = { id: row.id, sortOrder: row.sort_order, comment: row.comment };

  const link = row.shop_links;
  if (link?.stores) {
    if (isHiddenByCheck(toShopLinkCheckStatus(link.check_status))) {
      return null;
    }
    return {
      ...base,
      source: "shop_link",
      link: {
        id: link.id,
        kind: toShopLinkKind(link.kind),
        title: link.title,
        url: link.url,
        brand: link.brand,
        asin: link.asin,
        imageUrl: link.image_url,
        coupon: mapLinkCoupon(link),
        store: mapStore(link.stores),
      },
    };
  }

  const coupon = row.coupons;
  if (coupon?.stores && isCouponLive(coupon.starts_at, coupon.expires_at)) {
    return {
      ...base,
      source: "coupon",
      coupon: {
        id: coupon.id,
        type: toCouponType(coupon.type),
        discountLabel: coupon.discount_label,
        title: coupon.title,
        code: coupon.code,
        description: coupon.description,
        expiresAt: coupon.expires_at,
        imageUrl: coupon.image_url,
        store: mapStore(coupon.stores),
      },
    };
  }

  return null;
}

function mapGuide(row: GuideRow): Guide {
  const items = row.guide_items
    .map(mapGuideItem)
    .filter((item): item is GuideItem => item !== null)
    .sort(compareOrder);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    intro: row.intro,
    metaDescription: row.meta_description,
    category: row.category,
    gender: row.gender,
    eventSlug: row.event_slug,
    howToChoose: row.how_to_choose,
    faq: readStoredFaq(row.faq),
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    items,
  };
}

// cache(): the page, its metadata and its picture ask in one request.
// No data cache: only this guide's own pages use it, and they are cached themselves.
export const getPublishedGuide = cache(
  async (slug: string): Promise<Guide | null> => {
    const supabase = getPublicClient();

    const { data, error } = await supabase
      .from("guides")
      .select(GUIDE_SELECT)
      .eq("slug", slug.toLowerCase())
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch guide: ${error.message}`);
    }

    return data ? mapGuide(data) : null;
  },
);

/** The photo of a guide item, whichever kind it is: a product link or a coupon. */
export function guideItemImageUrl(item: GuideItem): string | null {
  return item.source === "shop_link"
    ? item.link.imageUrl
    : item.coupon.imageUrl;
}

export const getPublishedGuides = cachedShared(
  "guides",
  async (): Promise<GuideSummary[]> => {
    const supabase = getPublicClient();

    const { data, error } = await supabase
      .from("guides")
      .select("slug, title, intro, meta_description, event_slug, updated_at")
      .eq("is_published", true)
      .order("updated_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch guides: ${error.message}`);
    }

    return data.map((row) => ({
      slug: row.slug,
      title: row.title,
      intro: row.intro,
      metaDescription: row.meta_description,
      eventSlug: row.event_slug,
      updatedAt: row.updated_at,
    }));
  },
  [CACHE_TAGS.guides],
);

/** Other guides: the same event first, then the rest, up to the limit. */
export function pickRelatedGuides(
  guides: GuideSummary[],
  current: Pick<Guide, "slug" | "eventSlug">,
  limit: number = RELATED_GUIDES_LIMIT,
): GuideSummary[] {
  const others = guides.filter((guide) => guide.slug !== current.slug);
  const sameEvent = others.filter(
    (guide) =>
      current.eventSlug !== null && guide.eventSlug === current.eventSlug,
  );
  const rest = others.filter((guide) => !sameEvent.includes(guide));

  return [...sameEvent, ...rest].slice(0, limit);
}
