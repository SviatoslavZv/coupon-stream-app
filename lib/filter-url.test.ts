// lib/filter-url.test.ts

import { describe, expect, it } from "vitest";
import { buildFilterHref } from "@/lib/filter-url";

describe("buildFilterHref", () => {
  it("adds a filter and keeps the others", () => {
    expect(
      buildFilterHref("/category/shoes", { gender: "Women" }, "brand", "Nike"),
    ).toBe("/category/shoes?gender=Women&brand=Nike");
  });

  it("switches a filter off when it is already on", () => {
    expect(
      buildFilterHref(
        "/category/shoes",
        { gender: "Women", brand: "Nike" },
        "brand",
        "Nike",
      ),
    ).toBe("/category/shoes?gender=Women");
  });

  it("replaces the value of the same filter", () => {
    expect(
      buildFilterHref(
        "/brand/nike",
        { category: "Shoes" },
        "category",
        "Clothing",
      ),
    ).toBe("/brand/nike?category=Clothing");
  });

  it("returns the bare page when nothing is left", () => {
    expect(
      buildFilterHref(
        "/brand/nike",
        { category: "Shoes" },
        "category",
        "Shoes",
      ),
    ).toBe("/brand/nike");
  });
});
