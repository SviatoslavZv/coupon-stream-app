// lib/schemas/stores.test.ts

import { describe, expect, it } from "vitest";
import { StoreSchema } from "@/lib/schemas/stores";

// The form sends every field as text, the way FormData does
const FORM = {
  name: "Famous Footwear",
  slug: "famous-footwear",
  logoUrl: "https://example.com/logo.png",
  affiliateLink: "",
  websiteUrl: "",
  bannerUrl: "https://example.com/banner.jpg",
  bannerLink: "https://example.com/click",
};

describe("StoreSchema banner size", () => {
  it("reads the measured size as whole numbers", () => {
    const parsed = StoreSchema.parse({
      ...FORM,
      bannerWidth: "728",
      bannerHeight: "90",
    });
    expect(parsed.bannerWidth).toBe(728);
    expect(parsed.bannerHeight).toBe(90);
  });

  it("keeps an unmeasured size empty", () => {
    const parsed = StoreSchema.parse({
      ...FORM,
      bannerWidth: "",
      bannerHeight: "",
    });
    expect(parsed.bannerWidth).toBeNull();
    expect(parsed.bannerHeight).toBeNull();
  });

  it("refuses a size that cannot be real", () => {
    for (const bad of ["0", "-5", "12.5", "abc", "20000"]) {
      expect(
        StoreSchema.safeParse({ ...FORM, bannerWidth: bad, bannerHeight: "90" })
          .success,
      ).toBe(false);
    }
  });
});

describe("StoreSchema about and FAQ", () => {
  it("has no FAQ when the form sends none", () => {
    const parsed = StoreSchema.parse(FORM);
    expect(parsed.about).toBeNull();
    expect(parsed.faq).toEqual([]);
  });

  it("keeps the store's own text and at most two questions", () => {
    const pair = { question: "Does it ship to Canada?", answer: "Yes." };
    expect(
      StoreSchema.parse({ ...FORM, about: " Shoes.\r\nBoots. ", faq: [pair] }),
    ).toMatchObject({ about: "Shoes.\nBoots.", faq: [pair] });
    expect(
      StoreSchema.safeParse({ ...FORM, faq: [pair, pair, pair] }).success,
    ).toBe(false);
  });
});
