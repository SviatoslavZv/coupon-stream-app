import { describe, expect, it } from "vitest";
import {
  buildProductCouponDraft,
  discountPercent,
  formatUsd,
  isUsdSale,
  matchKnownBrand,
} from "@/lib/product-coupon";

describe("formatUsd", () => {
  it("drops cents for whole dollars and keeps two digits otherwise", () => {
    expect(formatUsd(69)).toBe("$69");
    expect(formatUsd(34.95)).toBe("$34.95");
    expect(formatUsd(24.5)).toBe("$24.50");
  });
});

describe("discountPercent", () => {
  it("rounds down so the label never promises more", () => {
    expect(discountPercent(34.95, 69)).toBe(49);
    expect(discountPercent(49, 98)).toBe(50);
  });
});

describe("isUsdSale", () => {
  it("needs USD, both prices and a real discount", () => {
    expect(isUsdSale({ title: "x", price: 30, was: 60, currency: "USD" })).toBe(
      true,
    );
    expect(isUsdSale({ title: "x", price: 30, was: 60, currency: "EUR" })).toBe(
      false,
    );
    expect(isUsdSale({ title: "x", price: 30, currency: "USD" })).toBe(false);
    expect(isUsdSale({ title: "x", price: 60, was: 60, currency: "USD" })).toBe(
      false,
    );
  });
});

describe("matchKnownBrand", () => {
  it("returns our spelling of a known brand and null for others", () => {
    expect(matchKnownBrand("brixton", ["Brixton", "Ecko Unltd"])).toBe(
      "Brixton",
    );
    expect(matchKnownBrand("Unknown Co", ["Brixton"])).toBeNull();
    expect(matchKnownBrand(undefined, ["Brixton"])).toBeNull();
  });
});

describe("buildProductCouponDraft", () => {
  it("builds our usual sale coupon for one product", () => {
    const draft = buildProductCouponDraft({
      product: {
        title: "Wheaton Hoodie",
        brand: "Brixton",
        price: 34.95,
        was: 69,
        currency: "USD",
      },
      storeId: "store-1",
      affiliateLink: "https://click.example.com/deep",
      imageUrl: "https://cdn.example.com/hoodie.jpg",
      knownBrands: ["Brixton"],
      today: new Date("2026-12-09T10:00:00Z"),
    });

    expect(draft).toEqual({
      storeId: "store-1",
      type: "sale",
      discountLabel: "49% OFF",
      title: "Brixton Wheaton Hoodie for $34.95",
      description: "On sale for $34.95, down from $69.",
      expiresAt: "2026-12-16",
      brand: "Brixton",
      affiliateLink: "https://click.example.com/deep",
      imageUrl: "https://cdn.example.com/hoodie.jpg",
    });
  });

  it("keeps an unknown brand in the title but leaves the brand field empty", () => {
    const draft = buildProductCouponDraft({
      product: { title: "Cozy Slipper", brand: "Nova", price: 20, was: 40 },
      storeId: "store-1",
      affiliateLink: null,
      knownBrands: ["Brixton"],
    });

    expect(draft.title).toBe("Nova Cozy Slipper for $20");
    expect(draft.brand).toBeNull();
  });

  it("uses the store's name when the product brand is a licensee we don't know", () => {
    const draft = buildProductCouponDraft({
      product: {
        title: "The Classic ECKO Fleece Hoodie",
        brand: "ThreadC",
        price: 49,
        was: 98,
      },
      storeId: "store-1",
      storeName: "Ecko Unltd",
      affiliateLink: null,
      knownBrands: ["Ecko Unltd", "Brixton"],
    });

    expect(draft.brand).toBe("Ecko Unltd");
    expect(draft.title).toBe(
      "Ecko Unltd The Classic ECKO Fleece Hoodie for $49",
    );
  });

  it("keeps the product brand at a store that sells many brands", () => {
    const draft = buildProductCouponDraft({
      product: {
        title: "Women's Adrenaline GTS 25 Running Shoe",
        brand: "Brooks",
        price: 109.99,
        was: 154.99,
      },
      storeId: "store-2",
      storeName: "Famous Footwear",
      affiliateLink: null,
      knownBrands: ["Brooks"],
    });

    expect(draft.brand).toBe("Brooks");
    expect(draft.title).toBe(
      "Brooks Women's Adrenaline GTS 25 Running Shoe for $109.99",
    );
    expect(draft.discountLabel).toBe("29% OFF");
  });
});
