// lib/network-links.test.ts

import { describe, expect, it } from "vitest";
import {
  buildDeepLink,
  extractNetworkLinkId,
  findStoreByPage,
  withTrackingId,
} from "@/lib/network-links";

describe("buildDeepLink", () => {
  const PRODUCT = "https://www.zulily.com/products/dkny-sheath-dress-21";

  it("builds a Rakuten deep link from the store's deeplink", () => {
    const result = buildDeepLink(
      "https://click.linksynergy.com/deeplink?id=trUnQrHBRso&mid=54167&murl=https%3A%2F%2Fwww.zulily.com%2F",
      "https://www.zulily.com",
      PRODUCT,
    );

    expect(result).toEqual({
      ok: true,
      url: "https://click.linksynergy.com/deeplink?id=trUnQrHBRso&mid=54167&murl=https%3A%2F%2Fwww.zulily.com%2Fproducts%2Fdkny-sheath-dress-21",
    });
  });

  it("builds a CJ deep link and drops utm_ tags and the #anchor", () => {
    const result = buildDeepLink(
      "https://www.dpbolvw.net/click-101847176-15000000",
      "https://untilgone.com",
      "https://untilgone.com/products/boots.html?utm_source=x&size=8#reviews",
    );

    expect(result).toEqual({
      ok: true,
      url: "https://www.dpbolvw.net/click-101847176-15000000?url=https%3A%2F%2Funtilgone.com%2Fproducts%2Fboots.html%3Fsize%3D8",
    });
  });

  it("refuses a page from another site", () => {
    const result = buildDeepLink(
      "https://www.dpbolvw.net/click-101847176-15000000",
      "https://untilgone.com",
      "https://dailysteals.com/products/boots.html",
    );

    expect(result.ok).toBe(false);
  });

  it("refuses a page without https", () => {
    const result = buildDeepLink(
      "https://www.dpbolvw.net/click-101847176-15000000",
      "https://untilgone.com",
      "http://untilgone.com/products/boots.html",
    );

    expect(result.ok).toBe(false);
  });
});

describe("extractNetworkLinkId", () => {
  it.each([
    ["https://www.kqzyfj.com/click-101847176-17402190", "17402190"],
    [
      "https://click.linksynergy.com/fs-bin/click?id=trUnQrHBRso&offerid=1608634.36&type=3",
      "1608634.36",
    ],
    // A deep link has no ID of one link
    ["https://www.dpbolvw.net/click-101847176-1?url=https%3A%2F%2Fa.com", null],
    ["https://www.zulily.com/", null],
  ])("%s → %s", (url, id) => {
    expect(extractNetworkLinkId(url)).toBe(id);
  });
});

describe("findStoreByPage", () => {
  const STORES = [
    { id: "gang", websiteUrl: "https://watchgang.com" },
    { id: "gang-shop", websiteUrl: "https://shop.watchgang.com" },
    { id: "no-site", websiteUrl: null },
  ];

  it("prefers the most specific site", () => {
    expect(
      findStoreByPage("https://shop.watchgang.com/products/a", STORES)?.id,
    ).toBe("gang-shop");
  });

  it("finds the store by its main site", () => {
    expect(findStoreByPage("https://www.watchgang.com/", STORES)?.id).toBe(
      "gang",
    );
  });

  it("finds nothing for an unknown site", () => {
    expect(findStoreByPage("https://example.com/", STORES)).toBeUndefined();
  });
});

describe("withTrackingId", () => {
  it("adds sid to a CJ link and u1 to a Rakuten link", () => {
    expect(
      withTrackingId("https://www.dpbolvw.net/click-1-2", "guide-boots"),
    ).toBe("https://www.dpbolvw.net/click-1-2?sid=guide-boots");
    expect(
      withTrackingId(
        "https://click.linksynergy.com/deeplink?id=a&mid=1",
        "guide-boots",
      ),
    ).toBe("https://click.linksynergy.com/deeplink?id=a&mid=1&u1=guide-boots");
  });

  it("leaves other links as they are", () => {
    expect(withTrackingId("https://www.amazon.com/dp/B000", "x")).toBe(
      "https://www.amazon.com/dp/B000",
    );
  });
});
