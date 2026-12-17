// lib/constants/faq.test.ts

import { describe, expect, it } from "vitest";
import { getStoreFaq } from "@/lib/constants/faq";

const text = (hasCode: boolean, count = 3) =>
  getStoreFaq("Famous Footwear", count, hasCode)
    .map((item) => `${item.question} ${item.answer}`)
    .join(" ");

describe("getStoreFaq", () => {
  it("talks about promo codes when the store has a live code", () => {
    expect(text(true)).toContain(
      "How do I apply a Famous Footwear promo code?",
    );
    expect(text(true)).toContain("promo code not working");
  });

  it("never promises a promo code when there is none", () => {
    expect(text(false).toLowerCase()).not.toContain("promo code");
    expect(text(false)).toContain("How do I use a Famous Footwear coupon?");
  });

  it("counts offers in the right form", () => {
    expect(text(false, 1)).toContain("features 1 active offer for");
    expect(text(false, 42)).toContain("features 42 active offers for");
  });
});
