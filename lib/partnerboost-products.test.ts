// lib/partnerboost-products.test.ts

import { describe, expect, it } from "vitest";
import { readProductList } from "@/lib/partnerboost-products";

/** A product as PartnerBoost sends it, with every field in the expected form */
function rawProduct(overrides: Record<string, unknown> = {}) {
  return {
    product_id: "123",
    asin: "B0H4V7FQ4L",
    parent_asin: "B0PARENT01",
    product_name: "Sherpa Pullover",
    image: "http://m.media-amazon.com/x.jpg",
    brand_id: 42,
    brand_name: "G Gradual",
    commission: "25%",
    discount_price: "$39.99",
    availability: "IN_STOCK",
    ...overrides,
  };
}

describe("readProductList", () => {
  it("reads products in the expected form", () => {
    const { products, unreadable } = readProductList([rawProduct()]);
    expect(unreadable).toEqual([]);
    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({
      asin: "B0H4V7FQ4L",
      commissionPercent: 25,
      inStock: true,
      imageUrl: "https://m.media-amazon.com/x.jpg",
    });
  });

  it("keeps a broken product with its ASIN and the reason, instead of dropping it", () => {
    const { products, unreadable } = readProductList([
      rawProduct(),
      rawProduct({ asin: "B000000002", discount_price: 39.99 }),
    ]);
    expect(products.map((product) => product.asin)).toEqual(["B0H4V7FQ4L"]);
    expect(unreadable).toHaveLength(1);
    expect(unreadable[0].asin).toBe("B000000002");
    expect(unreadable[0].problem).toContain("discount_price");
  });

  it("reports a broken product even when its ASIN is unreadable too", () => {
    const { unreadable } = readProductList([
      rawProduct({ asin: 12345 }),
      "not a product",
      null,
    ]);
    expect(unreadable.map((item) => item.asin)).toEqual([null, null, null]);
    expect(unreadable[0].problem).toContain("asin");
  });

  it("takes the ASIN of a broken product even in lower case or with spaces", () => {
    const { unreadable } = readProductList([
      rawProduct({ asin: " b000000003 ", brand_id: "42" }),
    ]);
    expect(unreadable[0].asin).toBe("B000000003");
  });
});
