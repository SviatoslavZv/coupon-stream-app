import { describe, expect, it } from "vitest";
import { mainCategory, pickSimilarStores } from "@/lib/similar-stores";
import type { Store } from "@/types";

function store(slug: string, offerCount: number): Store {
  return { id: slug, slug, name: slug, logoUrl: "", offerCount, bestOffer: "" };
}

describe("mainCategory", () => {
  it("picks the most common category, ignoring empty ones", () => {
    expect(mainCategory(["shoes", null, "clothing", "shoes"])).toBe("shoes");
    expect(mainCategory([null, null])).toBeNull();
    expect(mainCategory([])).toBeNull();
  });
});

describe("pickSimilarStores", () => {
  const all = [
    store("self", 0),
    store("a", 3),
    store("b", 9),
    store("c", 1),
    store("empty", 0),
    store("d", 5),
  ];

  it("puts the same category first, then the busiest, never itself or empty stores", () => {
    expect(
      pickSimilarStores(["c", "self", "empty"], all, "self", 3).map(
        (s) => s.slug,
      ),
    ).toEqual(["c", "b", "d"]);
  });

  it("falls back to the busiest stores without a category", () => {
    expect(pickSimilarStores([], all, "self").map((s) => s.slug)).toEqual([
      "b",
      "d",
      "a",
      "c",
    ]);
  });
});
