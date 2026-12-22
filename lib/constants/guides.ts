// lib/constants/guides.ts

export const INTRO_RECOMMENDED_WORDS = { min: 100, max: 200 } as const;

export const META_DESCRIPTION_MAX = 160;

/** "How to choose" under the products: own text for search engines and readers */
export const HOW_TO_CHOOSE_MAX = 3000;
export const HOW_TO_CHOOSE_RECOMMENDED_WORDS = { min: 150, max: 300 } as const;

/** The guide FAQ: a few real questions; the database allows at most GUIDE_FAQ_MAX */
export const GUIDE_FAQ_MAX = 5;
export const GUIDE_FAQ_RECOMMENDED = { min: 3, max: 5 } as const;

/** Fewer items than this, and a guide looks thin to readers and search engines */
export const GUIDE_MIN_ITEMS = 6;

/** A comment shorter than this says too little about the product */
export const GUIDE_COMMENT_MIN_LENGTH = 60;

export const GUIDE_ITEM_SOURCES = ["shop_link", "coupon"] as const;

export type GuideItemSource = (typeof GUIDE_ITEM_SOURCES)[number];

export const GUIDE_ITEM_SOURCE_LABELS: Record<GuideItemSource, string> = {
  shop_link: "Shop link",
  coupon: "Coupon",
};

export const GUIDE_ITEM_MOVE_DIRECTIONS = ["up", "down"] as const;

export const SORT_ORDER_STEP = 10;

export const GUIDE_EXCERPT_LENGTH = 180;

export const RELATED_GUIDES_LIMIT = 3;
