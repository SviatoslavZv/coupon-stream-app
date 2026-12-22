// lib/guide-checklist.test.ts

import { describe, expect, it } from "vitest";
import { buildGuideChecklist, type ChecklistItem } from "@/lib/guide-checklist";

const GOOD_COMMENT =
  "A relaxed-fit fleece hoodie with a small screen-printed graphic on the chest.";
const GOOD_INTRO = Array.from({ length: 120 }, () => "word").join(" ");

function item(overrides: Partial<ChecklistItem> = {}): ChecklistItem {
  return {
    source: "shop_link",
    isVisible: true,
    hasImage: true,
    comment: GOOD_COMMENT,
    ...overrides,
  };
}

const GOOD_ITEMS = Array.from({ length: 6 }, () => item());
const GOOD_GUIDE = {
  intro: GOOD_INTRO,
  metaDescription: "Cozy hoodies.",
  howToChoose: Array.from({ length: 200 }, () => "word").join(" "),
  faqCount: 4,
};

function problems(results: ReturnType<typeof buildGuideChecklist>) {
  return results.filter((result) => !result.ok).map((result) => result.id);
}

describe("buildGuideChecklist", () => {
  it("is all green for a guide that follows our rules", () => {
    expect(problems(buildGuideChecklist(GOOD_GUIDE, GOOD_ITEMS))).toEqual([]);
  });

  it("names the positions of hidden items and coupons", () => {
    const results = buildGuideChecklist(GOOD_GUIDE, [
      item(),
      item({ source: "coupon", isVisible: false }),
      ...GOOD_ITEMS,
    ]);
    const hidden = results.find((result) => result.id === "hidden");
    expect(hidden?.text).toContain("#2");
    expect(problems(results)).toEqual(["hidden", "coupons"]);
  });

  it("counts only items shown on the site", () => {
    const items = [...GOOD_ITEMS.slice(0, 5), item({ isVisible: false })];
    expect(problems(buildGuideChecklist(GOOD_GUIDE, items))).toContain("count");
  });

  it("catches prices and ratings in comments", () => {
    const items = [
      item({ comment: `${GOOD_COMMENT} Now only $29.99.` }),
      item({ comment: `${GOOD_COMMENT} Rated 4.8 out of 5.` }),
      ...GOOD_ITEMS,
    ];
    const prices = buildGuideChecklist(GOOD_GUIDE, items).find(
      (result) => result.id === "prices",
    );
    expect(prices?.text).toContain("#1, #2");
  });

  it("catches <br> in the intro and a missing meta description", () => {
    const results = buildGuideChecklist(
      { ...GOOD_GUIDE, intro: `${GOOD_INTRO}<br>More`, metaDescription: null },
      GOOD_ITEMS,
    );
    expect(problems(results)).toEqual(["html", "meta"]);
  });

  it("asks for How to choose and an FAQ, without blocking", () => {
    const results = buildGuideChecklist(
      { ...GOOD_GUIDE, howToChoose: null, faqCount: 1 },
      GOOD_ITEMS,
    );
    expect(problems(results)).toEqual(["howToChoose", "faq"]);
    expect(
      results.find((result) => result.id === "howToChoose")?.text,
    ).toContain('No "How to choose" yet');
  });
});
