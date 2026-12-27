// lib/page-texts.ts
//
// The pages whose editorial text the admin writes (/admin/pages), with what
// each one takes. The table public.page_texts keeps one row per key and only
// the outer bounds; the tighter limits and the advice for the writer live
// here, next to the pages that show the texts.

import { CATEGORIES } from "@/lib/constants/taxonomy";

export interface PageTextSpec {
  /** The row's key: the page address without the leading slash */
  key: string;
  /** The page address on the site */
  path: string;
  /** How the admin list names the page */
  label: string;
  /** The page group in the admin list */
  group: "Site" | "Categories";
  intro: { max: number; words: { min: number; max: number } };
  body: { max: number; words: { min: number; max: number } };
  /** The most questions; 0 hides the FAQ fields */
  faqMax: number;
  /** What to aim for, shown above the form */
  advice: string;
}

const SITE_PAGES: PageTextSpec[] = [
  {
    key: "about",
    path: "/about",
    label: "About",
    group: "Site",
    intro: { max: 600, words: { min: 30, max: 80 } },
    body: { max: 6000, words: { min: 300, max: 700 } },
    faqMax: 0,
    advice:
      "Who runs CouponCreek, why it exists, what makes it different (hand-picked fashion stores, guides, honest labels), how it earns money (affiliate commissions, never paid placement of fake deals).",
  },
  {
    key: "how-we-verify",
    path: "/how-we-verify",
    label: "How we find & verify coupons",
    group: "Site",
    intro: { max: 600, words: { min: 30, max: 80 } },
    body: { max: 8000, words: { min: 400, max: 900 } },
    faqMax: 6,
    advice:
      "Where offers come from (affiliate networks, store newsletters and sites), what “Verified” means and when the date changes, how expired offers are handled, how to report a code that did not work.",
  },
  {
    key: "contact",
    path: "/contact",
    label: "Contact",
    group: "Site",
    intro: { max: 600, words: { min: 20, max: 60 } },
    body: { max: 3000, words: { min: 60, max: 250 } },
    faqMax: 0,
    advice:
      "The two addresses are shown by the page itself. The intro and text say what to write about and how fast we answer.",
  },
];

const CATEGORY_PAGES: PageTextSpec[] = CATEGORIES.map((category) => ({
  key: `category/${category.slug}`,
  path: `/category/${category.slug}`,
  label: category.label,
  group: "Categories",
  intro: { max: 600, words: { min: 30, max: 70 } },
  body: { max: 3000, words: { min: 150, max: 300 } },
  faqMax: 5,
  advice: `The intro sits under the page title; the text and the FAQ sit under the store list. About shopping ${category.label.toLowerCase()} on sale: when stores discount, what to look for, how to combine offers.`,
}));

export const PAGE_TEXT_SPECS: readonly PageTextSpec[] = [
  ...SITE_PAGES,
  ...CATEGORY_PAGES,
];

export function findPageTextSpec(key: string): PageTextSpec | undefined {
  return PAGE_TEXT_SPECS.find((spec) => spec.key === key);
}

/** The key of a category page's text */
export const categoryTextKey = (slug: string) => `category/${slug}`;
