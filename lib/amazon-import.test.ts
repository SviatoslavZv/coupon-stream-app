// lib/amazon-import.test.ts

import { describe, expect, it } from "vitest";
import { buildProductTitle } from "@/lib/amazon-import";
import type { AmazonProduct } from "@/lib/partnerboost";

function product(name: string, brandName: string): AmazonProduct {
  return {
    productId: "1",
    asin: "B0CY5B2KJG",
    parentAsin: "B0CY5B2KJG",
    name,
    imageUrl: null,
    brandId: 138784,
    brandName,
    category: "Clothing, Shoes & Jewelry",
    subcategory: "Boots",
    couponPercent: null,
    discountPercent: null,
    commissionPercent: 15,
    currentPrice: "39.99",
    listPrice: "55.99",
    rating: 4.3,
    reviews: 425,
    inStock: true,
    updatedOn: null,
  };
}

const NO_SUGGESTION = {
  category: null,
  subcategory: null,
  gender: null,
  brand: null,
};

describe("buildProductTitle", () => {
  it("keeps Amazon's brand and ignores a misspelled PartnerBoost brand", () => {
    expect(
      buildProductTitle(
        product(
          "Jousen Men's Chelsea Boots Slip-On Casual Boots Retro Mens Boots",
          "JOUSNE",
        ),
        NO_SUGGESTION,
      ),
    ).toBe("Jousen Chelsea Boots Slip-On Casual Boots");
  });

  it("writes our brand once, in our spelling", () => {
    expect(
      buildProductTitle(
        product("NORTIV 8 Men's Waterproof Hiking Boots, Brown", "NORTIV 8"),
        { ...NO_SUGGESTION, brand: "Nortiv 8" },
      ),
    ).toBe("Nortiv 8 Waterproof Hiking Boots");
  });
});
