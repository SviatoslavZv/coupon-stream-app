import type { CouponType } from "@/lib/constants/coupons";
import type { FaqItem } from "@/lib/constants/faq";

export interface Store {
  id: string;
  slug: string;
  name: string;
  logoUrl: string;
  offerCount: number;
  bestOffer: string;
  lastModified?: string;
  bannerUrl?: string | null;
  bannerLink?: string | null;
  /** Measured in the admin: lets the store page reserve the banner's place */
  bannerWidth?: number | null;
  bannerHeight?: number | null;
}

export interface Coupon {
  id: string;
  type: CouponType;
  discountLabel: string;
  title: string;
  code?: string;
  description: string;
  expiresAt: string;
  lastVerifiedAt?: string | null;
  /** Product picture, set for Amazon coupons; most store-wide offers have none. */
  imageUrl: string | null;
}

export interface GuideStore {
  name: string;
  slug: string;
  /** Shown in guide cards that have no product photo */
  logoUrl: string | null;
}

export interface GuideLinkCoupon {
  percent: number;
  checkedAt: string;
}

interface GuideShopLink {
  id: string;
  kind: "product" | "section";
  title: string;
  url: string;
  brand: string | null;
  asin: string | null;
  imageUrl: string | null;
  coupon: GuideLinkCoupon | null;
  store: GuideStore;
}

interface GuideCoupon {
  id: string;
  type: Coupon["type"];
  discountLabel: string;
  title: string;
  code: string | null;
  description: string;
  expiresAt: string;
  imageUrl: string | null;
  store: GuideStore;
}

interface GuideItemBase {
  id: string;
  sortOrder: number;
  comment: string;
}

export type GuideItem =
  | (GuideItemBase & { source: "shop_link"; link: GuideShopLink })
  | (GuideItemBase & { source: "coupon"; coupon: GuideCoupon });

export interface Guide {
  id: string;
  slug: string;
  title: string;
  intro: string;
  metaDescription: string | null;
  category: string | null;
  gender: string | null;
  eventSlug: string | null;
  /** Plain text (lib/plain-text.ts) shown under the products; null when not written */
  howToChoose: string | null;
  faq: FaqItem[];
  publishedAt: string | null;
  updatedAt: string;
  items: GuideItem[];
}

export type GuideSummary = Pick<
  Guide,
  "slug" | "title" | "intro" | "metaDescription" | "eventSlug" | "updatedAt"
>;

/** What a server action sends back to its form: an error to show, or a success flag. */
export interface FormState {
  error?: string;
  success?: boolean;
}

/** What the admin's "Check photos" found for a guide's collage pin */
export interface PinPhotoCheck {
  error?: string;
  /** How many photos loaded, of `wanted` */
  loaded?: number;
  wanted?: number;
  /** The items whose photos loaded, as numbers for ?items= */
  loadedItems?: number[];
  /** Items whose photos did not load, with their store: usually a store behind Cloudflare */
  failed?: { position: number; store: string }[];
}

/** Result of moving a guide item: on success, the place it ended up at (1 = first) */
export interface MoveState extends FormState {
  position?: number;
}
