import { describe, expect, it } from "vitest";
import {
  buildIndexNowBody,
  isValidIndexNowKey,
  pickChangedUrls,
} from "@/lib/indexnow-payload";

const SITE = "https://www.couponcreek.com";

describe("isValidIndexNowKey", () => {
  it("accepts a hex key and rejects missing or short ones", () => {
    expect(isValidIndexNowKey("3f2a9c4b7d1e8f60a5b2c9d4e7f1a3b6")).toBe(true);
    expect(isValidIndexNowKey(undefined)).toBe(false);
    expect(isValidIndexNowKey("short")).toBe(false);
    expect(isValidIndexNowKey("has spaces in it")).toBe(false);
  });
});

describe("pickChangedUrls", () => {
  it("keeps pages changed since the date and skips pages without a date", () => {
    const since = new Date("2026-12-07T00:00:00Z");
    const pages = [
      { url: `${SITE}/store/zulily`, lastModified: "2026-12-07T09:30:00Z" },
      { url: `${SITE}/store/nortiv-8`, lastModified: "2026-12-01T10:00:00Z" },
      { url: `${SITE}/sales-calendar` },
      { url: `${SITE}/privacy-policy`, lastModified: "2026-07" },
    ];
    expect(pickChangedUrls(pages, since)).toEqual([`${SITE}/store/zulily`]);
  });
});

describe("buildIndexNowBody", () => {
  it("builds the body and drops URLs of other hosts", () => {
    const body = buildIndexNowBody(SITE, "3f2a9c4b7d1e8f60", [
      `${SITE}/guides/winter-boots`,
      "https://example.com/elsewhere",
    ]);
    expect(body).toEqual({
      host: "www.couponcreek.com",
      key: "3f2a9c4b7d1e8f60",
      keyLocation: `${SITE}/indexnow.txt`,
      urlList: [`${SITE}/guides/winter-boots`],
    });
  });
});
