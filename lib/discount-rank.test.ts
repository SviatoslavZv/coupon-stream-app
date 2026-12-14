// lib/discount-rank.test.ts

import { describe, expect, it } from "vitest";
import { bestDiscountLabel, compareDiscountLabels } from "@/lib/discount-rank";

function sorted(labels: string[]): string[] {
  return [...labels].sort(compareDiscountLabels);
}

describe("compareDiscountLabels", () => {
  it("puts percents first, then dollars, then everything else", () => {
    expect(sorted(["FREE SHIPPING", "$50 OFF", "10% OFF"])).toEqual([
      "10% OFF",
      "$50 OFF",
      "FREE SHIPPING",
    ]);
  });

  it("puts the bigger amount first within a kind", () => {
    expect(sorted(["20% OFF", "UP TO 60% OFF", "EXTRA 30% OFF"])).toEqual([
      "UP TO 60% OFF",
      "EXTRA 30% OFF",
      "20% OFF",
    ]);
    expect(sorted(["$10 OFF", "$1,200 OFF", "UP TO $150 OFF"])).toEqual([
      "$1,200 OFF",
      "UP TO $150 OFF",
      "$10 OFF",
    ]);
  });

  it("puts a sure discount before an 'up to' one of the same size", () => {
    expect(sorted(["UP TO 40% OFF", "40% OFF"])).toEqual([
      "40% OFF",
      "UP TO 40% OFF",
    ]);
  });

  it("counts BOGO 50% OFF as about 25% off the pair", () => {
    expect(sorted(["BOGO 50% OFF", "30% OFF", "20% OFF"])).toEqual([
      "30% OFF",
      "BOGO 50% OFF",
      "20% OFF",
    ]);
  });
});

describe("bestDiscountLabel", () => {
  it("picks the best label and leaves the list as it was", () => {
    const labels = ["FREE SHIPPING", "25% OFF", "$50 OFF"];
    expect(bestDiscountLabel(labels)).toBe("25% OFF");
    expect(labels).toEqual(["FREE SHIPPING", "25% OFF", "$50 OFF"]);
  });

  it("returns undefined for an empty list", () => {
    expect(bestDiscountLabel([])).toBeUndefined();
  });
});
