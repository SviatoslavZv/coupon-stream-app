// lib/quick-add.test.ts

import { describe, expect, it } from "vitest";
import { resolveQuickAdd } from "@/lib/quick-add";

const STORES = [
  { id: "zulily", name: "Zulily", websiteUrl: "https://www.zulily.com" },
  { id: "untilgone", name: "UntilGone", websiteUrl: "https://untilgone.com" },
];

describe("resolveQuickAdd", () => {
  it("takes a 10-character ASIN in any case", () => {
    expect(resolveQuickAdd(" b0frl4ytph ", STORES)).toEqual({
      kind: "amazon",
      asin: "B0FRL4YTPH",
    });
  });

  it("takes the ASIN from an Amazon product link", () => {
    expect(
      resolveQuickAdd(
        "https://www.amazon.com/Some-Hoodie/dp/B0BD75KLRD?th=1",
        STORES,
      ),
    ).toEqual({ kind: "amazon", asin: "B0BD75KLRD" });
  });

  it("refuses short amzn.to links", () => {
    expect(resolveQuickAdd("https://amzn.to/3abc", STORES).kind).toBe("error");
  });

  it("finds our store by the page, even without https://", () => {
    expect(
      resolveQuickAdd("untilgone.com/products/boots.html", STORES),
    ).toEqual({
      kind: "store",
      store: STORES[1],
      productUrl: "https://untilgone.com/products/boots.html",
    });
  });

  it("says when the site is not one of our stores", () => {
    expect(resolveQuickAdd("https://example.com/p/1", STORES).kind).toBe(
      "error",
    );
  });

  it("asks for input when the field is empty", () => {
    expect(resolveQuickAdd("   ", STORES).kind).toBe("error");
  });
});
