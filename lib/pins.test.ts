// lib/pins.test.ts

import { describe, expect, it } from "vitest";
import {
  pinDestinationUrl,
  pinImagePath,
  PIN_DESIGN_VERSION,
  guideStoreNames,
  parseItemNumbers,
  parsePinVariant,
  pinTitleFontSize,
  readPinQuery,
  requestedItems,
} from "@/lib/pins";

function query(text: string) {
  return readPinQuery(new URLSearchParams(text));
}

describe("pinImagePath", () => {
  it("ends the path in .png, with the design version and the query after it", () => {
    expect(pinImagePath("gifts", "collage")).toBe(
      `/pins/gifts/collage.png?v=${PIN_DESIGN_VERSION}`,
    );
    expect(pinImagePath("gifts", "hero", { item: "2", tag: "ON SALE" })).toBe(
      `/pins/gifts/hero.png?v=${PIN_DESIGN_VERSION}&item=2&tag=ON+SALE`,
    );
  });

  it("gives a path the route reads back", () => {
    const path = pinImagePath("gifts", "hero", { title: "Dior J'adore" });
    const url = new URL(path, "https://www.couponcreek.com");
    expect(parsePinVariant(url.pathname.split("/").at(-1) ?? "")).toBe("hero");
    expect(readPinQuery(url.searchParams).title).toBe("Dior J'adore");
  });
});

describe("guideStoreNames", () => {
  it("lists each store once, in order, up to the limit", () => {
    const stores = [
      "Amazon",
      "Famous Footwear",
      "Amazon",
      " ",
      "Zulily",
      "Brixton",
      "UNice",
    ].map((name) => ({ name }));
    expect(guideStoreNames(stores)).toEqual([
      "Amazon",
      "Famous Footwear",
      "Zulily",
      "Brixton",
    ]);
    expect(guideStoreNames(stores, 2)).toEqual(["Amazon", "Famous Footwear"]);
  });
});

describe("pinDestinationUrl", () => {
  it("leads to the guide, marked as Pinterest traffic", () => {
    expect(pinDestinationUrl("https://www.couponcreek.com", "gifts")).toBe(
      "https://www.couponcreek.com/guides/gifts?utm_source=pinterest&utm_medium=social&utm_campaign=gifts",
    );
  });
});

describe("parsePinVariant", () => {
  it("reads the variant from a file name", () => {
    expect(parsePinVariant("collage.png")).toBe("collage");
    expect(parsePinVariant("hero.png")).toBe("hero");
  });

  it("refuses anything else", () => {
    for (const segment of ["collage", "abc.png", "hero.jpg", "HERO.png", ""]) {
      expect(parsePinVariant(segment)).toBeNull();
    }
  });
});

describe("parseItemNumbers", () => {
  it("keeps whole numbers from 1, in order, without repeats", () => {
    expect(parseItemNumbers("1, 3,3,abc,7,0,-2,2.5", 4)).toEqual([1, 3, 7]);
  });

  it("stops at the limit", () => {
    expect(parseItemNumbers("1,2,3,4,5,6", 4)).toEqual([1, 2, 3, 4]);
  });
});

describe("readPinQuery", () => {
  it("reads a full query", () => {
    expect(
      query(
        "title=Gifts She'll Love&sub=Hand-picked&tag=gift guide&items=1,3,5&item=2&v=2",
      ),
    ).toEqual({
      title: "Gifts She'll Love",
      sub: "Hand-picked",
      tag: "GIFT GUIDE",
      items: [1, 3, 5],
      item: 2,
    });
  });

  it("cleans spaces and drops a title that is empty or too long", () => {
    expect(query("title=  Dior   on  Sale ").title).toBe("Dior on Sale");
    expect(query("title=   ").title).toBeUndefined();
    expect(query(`title=${"a".repeat(61)}`).title).toBeUndefined();
    expect(query(`title=${"a".repeat(60)}`).title).toHaveLength(60);
  });

  it("drops text with symbols a pin should not draw", () => {
    expect(query("title=<script>alert(1)</script>").title).toBeUndefined();
    expect(query("title=Sale 🔥").title).toBeUndefined();
    expect(query(`tag=${"x".repeat(25)}`).tag).toBeUndefined();
  });

  it("drops wrong item numbers instead of failing", () => {
    expect(query("items=abc").items).toBeUndefined();
    expect(query("items=1,3,99").items).toEqual([1, 3, 99]);
    expect(query("item=0").item).toBeUndefined();
    expect(query("item=two").item).toBeUndefined();
  });

  it("gives an empty query for an address without one", () => {
    expect(query("")).toEqual({});
  });
});

describe("requestedItems", () => {
  const all = query("items=2,4&item=3");

  it("collage takes ?items=, hero takes ?item=", () => {
    expect(requestedItems("collage", all)).toEqual([2, 4]);
    expect(requestedItems("hero", all)).toEqual([3]);
  });

  it("is null when nothing was chosen", () => {
    expect(requestedItems("collage", query(""))).toBeNull();
    expect(requestedItems("hero", query("items=1"))).toBeNull();
  });
});

describe("pinTitleFontSize", () => {
  it("gets smaller as the title gets longer", () => {
    const short = pinTitleFontSize("Gifts for Her", true);
    const middle = pinTitleFontSize("Valentine's Gifts She'll Love", true);
    const long = pinTitleFontSize(
      "Designer Perfumes for Women on Sale Today",
      true,
    );
    expect(short).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(long);
    expect(long).toBeGreaterThanOrEqual(64);
    expect(short).toBeLessThanOrEqual(84);
  });

  it("has one more step for a guide title longer than ?title= allows", () => {
    expect(pinTitleFontSize("a".repeat(61), true)).toBeLessThan(
      pinTitleFontSize("a".repeat(60), true),
    );
  });

  it("is larger without photos", () => {
    expect(pinTitleFontSize("Gifts", false)).toBeGreaterThan(
      pinTitleFontSize("Gifts", true),
    );
  });
});
