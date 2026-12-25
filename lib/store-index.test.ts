import { describe, expect, it } from "vitest";

import {
  popularStores,
  readStoreIndex,
  searchStores,
  type StoreIndexEntry,
} from "@/lib/store-index";

const store = (name: string, offerCount: number): StoreIndexEntry => ({
  slug: name.toLowerCase().replaceAll(" ", "-"),
  name,
  logoUrl: "https://www.google.com/s2/favicons?domain=x.com",
  offerCount,
});

const index = [
  store("The Walking Company", 11),
  store("Walk-Ins", 2),
  store("Famous Footwear", 41),
  store("Bloomingdale's", 10),
];

describe("searchStores", () => {
  it("finds names containing the query, starts-with first", () => {
    expect(searchStores(index, "WALK").map((s) => s.name)).toEqual([
      "Walk-Ins",
      "The Walking Company",
    ]);
  });

  it("gives nothing for an empty query and respects the limit", () => {
    expect(searchStores(index, "  ")).toEqual([]);
    expect(searchStores(index, "o", 2)).toHaveLength(2);
  });
});

describe("popularStores", () => {
  it("puts the stores with most offers first", () => {
    expect(popularStores(index, 2).map((s) => s.name)).toEqual([
      "Famous Footwear",
      "The Walking Company",
    ]);
  });
});

describe("readStoreIndex", () => {
  it("keeps well-formed entries and drops the rest", () => {
    expect(
      readStoreIndex([index[0], { slug: 1 }, null, "x", index[1]]),
    ).toEqual([index[0], index[1]]);
    expect(readStoreIndex({ stores: [] })).toEqual([]);
  });
});
