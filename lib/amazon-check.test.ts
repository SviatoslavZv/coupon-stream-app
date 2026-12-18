// lib/amazon-check.test.ts

import { describe, expect, it } from "vitest";
import {
  decideCheck,
  isBatchTrusted,
  outcomesForBatch,
  type CheckOutcome,
} from "@/lib/amazon-check";
import type { AmazonProduct } from "@/lib/partnerboost-products";

const CHECKED_AT = "2026-12-18T03:00:00.000Z";

function product(asin: string, overrides: Partial<AmazonProduct> = {}) {
  return {
    productId: asin,
    asin,
    parentAsin: asin,
    name: "Product",
    imageUrl: null,
    brandId: 1,
    brandName: "Brand",
    category: null,
    subcategory: null,
    couponPercent: null,
    discountPercent: null,
    commissionPercent: 25,
    currentPrice: "$39.99",
    listPrice: null,
    rating: null,
    reviews: 0,
    inStock: true,
    updatedOn: null,
    ...overrides,
  } satisfies AmazonProduct;
}

/** Ten ASINs: A000000000 … A000000009 */
const TEN = Array.from({ length: 10 }, (_, i) => `A00000000${i}`);

describe("decideCheck", () => {
  it("sets the status from a product that came back", () => {
    const found = (p: AmazonProduct): CheckOutcome => ({
      kind: "found",
      product: p,
    });
    expect(decideCheck(found(product("A")), CHECKED_AT)).toEqual({
      check_status: "ok",
      coupon_percent: null,
      last_checked_at: CHECKED_AT,
    });
    expect(
      decideCheck(found(product("A", { inStock: false })), CHECKED_AT)
        ?.check_status,
    ).toBe("out_of_stock");
    expect(
      decideCheck(found(product("A", { commissionPercent: null })), CHECKED_AT)
        ?.check_status,
    ).toBe("no_commission");
  });

  it("marks not_found only when the product truly did not come back", () => {
    expect(decideCheck({ kind: "missing" }, CHECKED_AT)).toEqual({
      check_status: "not_found",
    });
  });

  it("changes nothing when in doubt", () => {
    expect(
      decideCheck({ kind: "unreadable", problem: "price" }, CHECKED_AT),
    ).toBeNull();
    expect(decideCheck({ kind: "unconfirmed" }, CHECKED_AT)).toBeNull();
  });
});

describe("isBatchTrusted", () => {
  it("trusts an answer with nothing unreadable", () => {
    expect(isBatchTrusted(10, [])).toBe(true);
  });

  it("trusts a few unreadable products with known ASINs", () => {
    expect(isBatchTrusted(10, [{ asin: "A000000001", problem: "x" }])).toBe(
      true,
    );
  });

  it("distrusts an unreadable product without an ASIN: it could be any of ours", () => {
    expect(isBatchTrusted(10, [{ asin: null, problem: "x" }])).toBe(false);
  });

  it("distrusts an answer where more than a quarter is unreadable", () => {
    const three = TEN.slice(0, 3).map((asin) => ({ asin, problem: "x" }));
    expect(isBatchTrusted(10, three)).toBe(false);
  });
});

describe("outcomesForBatch", () => {
  it("sorts every requested ASIN into found, unreadable or missing", () => {
    const outcomes = outcomesForBatch(
      TEN.slice(0, 4),
      [product(TEN[0])],
      [{ asin: TEN[1], problem: "discount_price: wrong type" }],
    );
    expect(outcomes.get(TEN[0])?.kind).toBe("found");
    expect(outcomes.get(TEN[1])).toEqual({
      kind: "unreadable",
      problem: "discount_price: wrong type",
    });
    expect(outcomes.get(TEN[2])?.kind).toBe("missing");
    expect(outcomes.get(TEN[3])?.kind).toBe("missing");
  });

  it("does not believe in missing products when the answer is broken", () => {
    const outcomes = outcomesForBatch(
      TEN,
      [product(TEN[0])],
      [{ asin: null, problem: "asin: wrong type" }],
    );
    expect(outcomes.get(TEN[0])?.kind).toBe("found");
    expect(outcomes.get(TEN[5])?.kind).toBe("unconfirmed");
  });

  it("the G Gradual case: PartnerBoost returns nothing, so not_found is right", () => {
    const outcomes = outcomesForBatch(["B0H4V7FQ4L"], [], []);
    expect(outcomes.get("B0H4V7FQ4L")?.kind).toBe("missing");
  });
});
