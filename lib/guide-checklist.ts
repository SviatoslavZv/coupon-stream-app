// lib/guide-checklist.ts

import {
  GUIDE_FAQ_RECOMMENDED,
  HOW_TO_CHOOSE_RECOMMENDED_WORDS,
  GUIDE_COMMENT_MIN_LENGTH,
  GUIDE_MIN_ITEMS,
  INTRO_RECOMMENDED_WORDS,
  META_DESCRIPTION_MAX,
} from "@/lib/constants/guides";
import { countWords } from "@/lib/utils";

/** What the checklist needs to know about one item of the guide */
export interface ChecklistItem {
  source: "shop_link" | "coupon";
  isVisible: boolean;
  hasImage: boolean;
  comment: string;
}

export interface ChecklistGuide {
  intro: string;
  metaDescription: string | null;
  howToChoose: string | null;
  faqCount: number;
}

export interface CheckResult {
  id: string;
  ok: boolean;
  /** What is checked, or what is wrong and where */
  text: string;
}

// A dollar price, or a rating like "4.5 stars", "4.8 out of 5", "1,200 reviews"
const PRICE_PATTERN = /\$\d/;
const RATING_PATTERN = /\b\d(?:\.\d)?\s*(?:stars?|out of 5)\b|\breviews?\b/i;
const HTML_TAG_PATTERN = /<\/?[a-z][^>]*>/i;

/** "#2, #5" — positions as people count them, from 1 */
function positions(
  items: readonly ChecklistItem[],
  test: (item: ChecklistItem) => boolean,
): string {
  return items
    .map((item, index) => (test(item) ? `#${index + 1}` : null))
    .filter((position): position is string => position !== null)
    .join(", ");
}

function check(
  id: string,
  problemAt: string,
  okText: string,
  problemText: (where: string) => string,
): CheckResult {
  return problemAt
    ? { id, ok: false, text: problemText(problemAt) }
    : { id, ok: true, text: okText };
}

/**
 * Everything worth a look before a guide goes live, from our own rules.
 * It only warns: some guides are fine to publish with a warning.
 */
export function buildGuideChecklist(
  guide: ChecklistGuide,
  items: readonly ChecklistItem[],
): CheckResult[] {
  const visible = items.filter((item) => item.isVisible).length;
  const words = countWords(guide.intro);
  const meta = guide.metaDescription?.trim() ?? "";
  const howToChooseWords = countWords(guide.howToChoose ?? "");

  return [
    visible >= GUIDE_MIN_ITEMS
      ? { id: "count", ok: true, text: `${visible} items shown on the site` }
      : {
          id: "count",
          ok: false,
          text: `Only ${visible} items shown on the site: aim for at least ${GUIDE_MIN_ITEMS}`,
        },
    check(
      "hidden",
      positions(items, (item) => !item.isVisible),
      "No hidden items",
      (where) =>
        `Hidden on the site (expired or out of stock): ${where}. Remove or replace them`,
    ),
    check(
      "coupons",
      positions(items, (item) => item.source === "coupon"),
      "Only product links, no coupons",
      (where) =>
        `Coupons expire and then vanish from the guide: ${where}. Prefer product links`,
    ),
    check(
      "photos",
      positions(items, (item) => !item.hasImage),
      "Every item has a photo",
      (where) => `No photo: ${where}`,
    ),
    check(
      "comments",
      positions(
        items,
        (item) => item.comment.trim().length < GUIDE_COMMENT_MIN_LENGTH,
      ),
      "Every comment says why the product is worth a look",
      (where) => `Very short comments: ${where}`,
    ),
    check(
      "prices",
      positions(
        items,
        (item) =>
          PRICE_PATTERN.test(item.comment) || RATING_PATTERN.test(item.comment),
      ),
      "No prices or ratings in comments",
      (where) =>
        `Prices and ratings change; keep them out of comments: ${where}`,
    ),
    words >= INTRO_RECOMMENDED_WORDS.min && words <= INTRO_RECOMMENDED_WORDS.max
      ? { id: "intro", ok: true, text: `Intro: ${words} words` }
      : {
          id: "intro",
          ok: false,
          text: `Intro: ${words} words, aim for ${INTRO_RECOMMENDED_WORDS.min}–${INTRO_RECOMMENDED_WORDS.max}`,
        },
    howToChooseWords >= HOW_TO_CHOOSE_RECOMMENDED_WORDS.min &&
    howToChooseWords <= HOW_TO_CHOOSE_RECOMMENDED_WORDS.max
      ? {
          id: "howToChoose",
          ok: true,
          text: `How to choose: ${howToChooseWords} words`,
        }
      : {
          id: "howToChoose",
          ok: false,
          text: howToChooseWords
            ? `How to choose: ${howToChooseWords} words, aim for ${HOW_TO_CHOOSE_RECOMMENDED_WORDS.min}–${HOW_TO_CHOOSE_RECOMMENDED_WORDS.max}`
            : `No "How to choose" yet: ${HOW_TO_CHOOSE_RECOMMENDED_WORDS.min}–${HOW_TO_CHOOSE_RECOMMENDED_WORDS.max} words of our own help the page get indexed`,
        },
    guide.faqCount >= GUIDE_FAQ_RECOMMENDED.min &&
    guide.faqCount <= GUIDE_FAQ_RECOMMENDED.max
      ? { id: "faq", ok: true, text: `FAQ: ${guide.faqCount} questions` }
      : {
          id: "faq",
          ok: false,
          text: `FAQ: ${guide.faqCount} questions, aim for ${GUIDE_FAQ_RECOMMENDED.min}–${GUIDE_FAQ_RECOMMENDED.max}`,
        },
    HTML_TAG_PATTERN.test(guide.intro) ||
    HTML_TAG_PATTERN.test(guide.howToChoose ?? "")
      ? {
          id: "html",
          ok: false,
          text: "The intro or How to choose has HTML tags like <br>: use an empty line between paragraphs",
        }
      : { id: "html", ok: true, text: "Texts are plain text" },
    meta && meta.length <= META_DESCRIPTION_MAX
      ? { id: "meta", ok: true, text: "Meta description is set" }
      : {
          id: "meta",
          ok: false,
          text: meta
            ? `Meta description is ${meta.length} characters, over ${META_DESCRIPTION_MAX}`
            : "No meta description: search engines will pick a random piece of text",
        },
  ];
}
