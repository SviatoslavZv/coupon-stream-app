// lib/product-title.test.ts

import { describe, expect, it } from "vitest";
import { replaceBrandPrefix } from "@/lib/product-title";

describe("replaceBrandPrefix", () => {
  it("swaps one brand for another", () => {
    expect(
      replaceBrandPrefix("Hanes EcoSmart Hoodie", "Hanes", "Champion"),
    ).toBe("Champion EcoSmart Hoodie");
  });

  it("adds a brand to a title without one", () => {
    expect(replaceBrandPrefix("EcoSmart Hoodie", "", "Hanes")).toBe(
      "Hanes EcoSmart Hoodie",
    );
  });

  it("removes the brand when it is cleared", () => {
    expect(replaceBrandPrefix("Hanes EcoSmart Hoodie", "Hanes", "")).toBe(
      "EcoSmart Hoodie",
    );
  });

  it("does not repeat a brand the title already starts with", () => {
    expect(replaceBrandPrefix("Nike Club Fleece Hoodie", "", "Nike")).toBe(
      "Nike Club Fleece Hoodie",
    );
  });

  it("leaves a brand in the middle alone", () => {
    expect(replaceBrandPrefix("Hoodie by Hanes", "Hanes", "Champion")).toBe(
      "Champion Hoodie by Hanes",
    );
  });
});
