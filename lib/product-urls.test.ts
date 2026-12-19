// lib/product-urls.test.ts

import { describe, expect, it } from "vitest";
import { mapWithConcurrency, parseProductUrls } from "@/lib/product-urls";

describe("parseProductUrls", () => {
  it("reads one address per line and keeps the order", () => {
    expect(
      parseProductUrls(
        "https://untilgone.com/products/a.html\nhttps://dailysteals.com/products/b.html\n",
      ).urls,
    ).toEqual([
      "https://untilgone.com/products/a.html",
      "https://dailysteals.com/products/b.html",
    ]);
  });

  it("counts the same page once, even with a different #anchor", () => {
    expect(
      parseProductUrls(
        "https://a.com/p/1#reviews https://a.com/p/1 https://a.com/p/1#size",
      ).urls,
    ).toEqual(["https://a.com/p/1"]);
  });

  it("skips text and http addresses, and says which", () => {
    const result = parseProductUrls("boots http://a.com/p/1 https://a.com/p/2");
    expect(result.urls).toEqual(["https://a.com/p/2"]);
    expect(result.skipped).toEqual(["boots", "http://a.com/p/1"]);
  });

  it("stops at the limit and counts the rest", () => {
    const text = ["1", "2", "3"].map((n) => `https://a.com/p/${n}`).join("\n");
    expect(parseProductUrls(text, 2)).toEqual({
      urls: ["https://a.com/p/1", "https://a.com/p/2"],
      skipped: [],
      overLimit: 1,
    });
  });
});

describe("mapWithConcurrency", () => {
  it("keeps the order and never runs more tasks at once than allowed", async () => {
    let running = 0;
    let peak = 0;
    const result = await mapWithConcurrency(
      [30, 10, 20, 5, 15],
      2,
      async (ms) => {
        running += 1;
        peak = Math.max(peak, running);
        await new Promise((resolve) => setTimeout(resolve, ms));
        running -= 1;
        return ms * 2;
      },
    );
    expect(result).toEqual([60, 20, 40, 10, 30]);
    expect(peak).toBe(2);
  });

  it("returns an empty list for no items", async () => {
    expect(await mapWithConcurrency([], 5, async (x: number) => x)).toEqual([]);
  });
});
