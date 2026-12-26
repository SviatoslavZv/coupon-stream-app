import { describe, expect, it } from "vitest";
import { couponPlacementPages, touchedPaths } from "@/lib/site-paths";

describe("touchedPaths", () => {
  it("maps stores, categories and brands to page addresses, each once", () => {
    expect(
      touchedPaths([
        { kind: "store", key: "Famous-Footwear" },
        { kind: "category", key: "shoes" },
        { kind: "brand", key: "nike" },
        { kind: "store", key: "famous-footwear" },
      ]),
    ).toEqual(["/brand/nike", "/category/shoes", "/store/famous-footwear"]);
  });

  it("skips unknown kinds and empty keys", () => {
    expect(
      touchedPaths([
        { kind: "guide", key: "x" },
        { kind: "store", key: "" },
      ]),
    ).toEqual([]);
  });
});

describe("couponPlacementPages", () => {
  it("lists the store, category and brand of a coupon", () => {
    expect(
      couponPlacementPages({
        category: "shoes",
        stores: { slug: "dsw" },
        brands: { slug: "nike" },
      }),
    ).toEqual([
      { kind: "store", key: "dsw" },
      { kind: "category", key: "shoes" },
      { kind: "brand", key: "nike" },
    ]);
  });

  it("leaves out what the coupon does not have", () => {
    expect(
      couponPlacementPages({ category: null, stores: null, brands: null }),
    ).toEqual([]);
  });
});
