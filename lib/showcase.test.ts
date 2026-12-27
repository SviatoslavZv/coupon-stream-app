import { describe, expect, it } from "vitest";
import { bestPerStore, buildShowcase } from "@/lib/showcase";

const offer = (id: string, store: string) => ({
  id,
  storeSlug: store,
  storeName: store.toUpperCase(),
  storeLogoUrl: null,
});

describe("buildShowcase", () => {
  // Ranked best first: store "a" has the best offer, then "b", then "c"
  const ranked = [
    offer("a1", "a"),
    offer("b1", "b"),
    offer("a2", "a"),
    offer("a3", "a"),
    offer("c1", "c"),
    offer("b2", "b"),
  ];

  it("keeps a few offers of the first stores, in the given order", () => {
    const showcase = buildShowcase(ranked, { stores: 2, perStore: 2 });
    expect(showcase.coupons.map((c) => c.id)).toEqual(["a1", "b1", "a2", "b2"]);
  });

  it("counts every offer and lists stores by how many they have", () => {
    const showcase = buildShowcase(ranked, { stores: 2, perStore: 2 });
    expect(showcase.offerCount).toBe(6);
    expect(showcase.stores.map((s) => [s.slug, s.offerCount])).toEqual([
      ["a", 3],
      ["b", 2],
      ["c", 1],
    ]);
  });
});

describe("bestPerStore", () => {
  it("keeps the first offer of each store", () => {
    expect(
      bestPerStore([offer("a1", "a"), offer("b1", "b"), offer("a2", "a")]).map(
        (c) => c.id,
      ),
    ).toEqual(["a1", "b1"]);
  });
});
