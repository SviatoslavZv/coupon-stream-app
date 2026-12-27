// lib/page-snippet.test.ts

import { describe, expect, it } from "vitest";
import {
  bestReadableDiscount,
  couponsHeading,
  hasPromoCode,
  storesPhrase,
  buildPageSnippet,
  DESCRIPTION_LIMIT,
  TITLE_LIMIT,
  type SnippetCoupon,
} from "@/lib/page-snippet";

const MONTHS = { month: "December 2026", shortMonth: "Dec 2026" };

const sale = (label: string, storeName?: string): SnippetCoupon => ({
  discountLabel: label,
  type: "sale",
  storeName,
});
const code = (label: string, storeName?: string): SnippetCoupon => ({
  discountLabel: label,
  type: "code",
  storeName,
});

function snippet(name: string, coupons: SnippetCoupon[], namesStores = false) {
  return buildPageSnippet({ name, coupons, namesStores, ...MONTHS });
}

describe("bestReadableDiscount", () => {
  it("reads percents, dollars and up to", () => {
    expect(bestReadableDiscount(["30% OFF"])?.title).toBe("30% Off");
    expect(bestReadableDiscount(["$25 OFF"])?.title).toBe("$25 Off");
    expect(bestReadableDiscount(["UP TO 60% OFF"])?.title).toBe(
      "Up to 60% Off",
    );
  });

  it("prints no number for labels that are not a plain discount", () => {
    for (const label of [
      "FREE SHIPPING",
      "SALE",
      "BOGO 50% OFF",
      "15-50% OFF",
    ]) {
      expect(bestReadableDiscount([label])).toBeNull();
    }
  });

  it("takes the best plain discount and skips the unreadable ones", () => {
    expect(
      bestReadableDiscount([
        "FREE SHIPPING",
        "20% OFF",
        "15-50% OFF",
        "$10 OFF",
      ])?.title,
    ).toBe("20% Off");
  });
});

describe("buildPageSnippet titles", () => {
  it("puts the discount and the month in a short title", () => {
    expect(snippet("Franco Sarto", [sale("UP TO 60% OFF")]).title).toBe(
      "Franco Sarto Coupons & Deals: Up to 60% Off",
    );
    expect(snippet("Mia", [sale("40% OFF")]).title).toBe(
      "Mia Coupons & Deals: 40% Off – Dec 2026",
    );
  });

  it("says Promo Codes only when a code is live", () => {
    expect(snippet("Brixton", [code("30% OFF")]).title).toBe(
      "Brixton Promo Codes & Coupons: 30% Off",
    );
    expect(snippet("Brixton", [sale("30% OFF")]).title).not.toContain(
      "Promo Codes",
    );
  });

  it("drops the month, then the long middle, but never the name or number", () => {
    const title = snippet("Dancewear Solutions", [code("UP TO 60% OFF")]).title;
    expect(title).toBe("Dancewear Solutions Coupons: Up to 60% Off");
    expect(title.length).toBeLessThanOrEqual(TITLE_LIMIT);
  });

  it("has no number without a plain discount", () => {
    expect(snippet("Rolex", [sale("SALE")]).title).toBe(
      "Rolex Coupons & Deals – Dec 2026",
    );
    expect(snippet("Rolex", [sale("FREE SHIPPING")]).title).toBe(
      "Rolex Coupons & Deals – Dec 2026",
    );
  });
});

describe("buildPageSnippet descriptions", () => {
  it("counts in the right form for one and many coupons", () => {
    expect(snippet("Brixton", [code("30% OFF")]).description).toBe(
      "1 active Brixton coupon, including 30% off. Hand-picked offers, updated December 2026.",
    );
    expect(
      snippet("Brixton", [code("30% OFF"), sale("UP TO 50% OFF")]).description,
    ).toBe(
      "2 active Brixton coupons and deals, including up to 50% off. Hand-picked offers, updated December 2026.",
    );
  });

  it("names one or two stores and counts three or more", () => {
    expect(
      snippet("Franco Sarto", [sale("30% OFF", "Famous Footwear")], true)
        .description,
    ).toContain("1 active Franco Sarto coupon at Famous Footwear,");
    expect(
      snippet(
        "Kate Spade",
        [sale("30% OFF", "Bloomingdale's"), sale("20% OFF", "Zulily")],
        true,
      ).description,
    ).toContain("at Bloomingdale's and Zulily,");
    expect(
      snippet(
        "Shoes",
        [
          sale("30% OFF", "A"),
          sale("20% OFF", "B"),
          sale("10% OFF", "C"),
          sale("15% OFF", "A"),
        ],
        true,
      ).description,
    ).toContain("4 active Shoes coupons and deals at 3 stores,");
  });

  it("leaves out the discount clause without a plain discount", () => {
    expect(
      snippet("Rolex", [sale("SALE", "The Luxury Closet")], true).description,
    ).toBe(
      "1 active Rolex coupon at The Luxury Closet. Hand-picked offers, updated December 2026.",
    );
  });

  it("says nothing about a count when nothing is live", () => {
    expect(snippet("Rolex", []).description).toBe(
      "Find the latest Rolex coupons and deals for December 2026 on CouponCreek.",
    );
  });

  it("stays within the limit, dropping the second sentence, then the store names", () => {
    const description = snippet(
      "The Extremely Long Department Store Name Outlet",
      [
        sale("UP TO 60% OFF", "Some Very Long Store Name One"),
        sale("20% OFF", "Another Very Long Store Name Two"),
      ],
      true,
    ).description;
    expect(description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    expect(description).not.toContain("Hand-picked");
    expect(description).toContain("at 2 stores");
  });
});

describe("storesPhrase", () => {
  it("names one or two stores, counts more, and says nothing for none", () => {
    expect(storesPhrase(["The Luxury Closet"], false)).toBe(
      "at The Luxury Closet",
    );
    expect(storesPhrase(["Zulily", "Bloomingdale's", "Zulily"], false)).toBe(
      "at Zulily and Bloomingdale's",
    );
    expect(storesPhrase(["A", "B", "C"], false)).toBe("at 3 stores");
    expect(storesPhrase(["A"], true)).toBe("at 1 store");
    expect(storesPhrase([], false)).toBe("");
  });
});

describe("hasPromoCode and couponsHeading", () => {
  it("say Promo Codes only when a code is among the coupons", () => {
    expect(hasPromoCode([sale("SALE"), code("30% OFF")])).toBe(true);
    expect(hasPromoCode([sale("SALE")])).toBe(false);
    expect(hasPromoCode([])).toBe(false);
    expect(couponsHeading(true)).toBe("Promo Codes & Coupons");
    expect(couponsHeading(false)).toBe("Coupons & Deals");
  });
});

describe("buildPageSnippet with showcase totals", () => {
  it("counts all offers and stores, not only the showcase", () => {
    const { description } = buildPageSnippet({
      name: "Shoes",
      coupons: [sale("UP TO 60% OFF")],
      namesStores: true,
      totals: { offers: 120, storeNames: ["A", "B", "C"] },
      ...MONTHS,
    });
    expect(description).toContain("120 active Shoes coupons");
    expect(description).toContain("at 3 stores");
  });
});
