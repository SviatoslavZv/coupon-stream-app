import { describe, expect, it } from "vitest";

import {
  cjDate,
  clip,
  countryList,
  httpsOrNull,
  isoOrNull,
  offerHash,
} from "@/lib/networks/normalize";
import type { NormalizedOffer } from "@/lib/networks/types";

describe("cjDate", () => {
  it("reads CJ's zoneless dates as UTC", () => {
    expect(cjDate("2027-12-31 15:59:00.0")).toBe("2027-12-31T15:59:00.000Z");
    expect(cjDate("2026-12-30 16:00:00")).toBe("2026-12-30T16:00:00.000Z");
  });

  it("gives null for empty or odd values", () => {
    expect(cjDate(null)).toBeNull();
    expect(cjDate("Dec 30 2026")).toBeNull();
  });
});

describe("isoOrNull", () => {
  it("reads Rakuten's short ISO dates", () => {
    expect(isoOrNull("2026-04-15T17:51Z")).toBe("2026-04-15T17:51:00.000Z");
    expect(isoOrNull("not a date")).toBeNull();
  });
});

describe("countryList", () => {
  it("splits, uppercases, dedupes and sorts", () => {
    expect(countryList("US, gb,US")).toEqual(["GB", "US"]);
    expect(countryList("United States")).toEqual([]);
    expect(countryList(null)).toEqual([]);
  });
});

describe("clip and httpsOrNull", () => {
  it("collapses spaces and cuts to the limit", () => {
    expect(clip("  a  b ", 10)).toBe("a b");
    expect(clip("abcdef", 4)).toBe("abc…");
    expect(clip("   ", 4)).toBeNull();
  });

  it("keeps only https addresses", () => {
    expect(httpsOrNull("https://shop.com/")).toBe("https://shop.com/");
    expect(httpsOrNull("http://shop.com/")).toBeNull();
  });
});

describe("offerHash", () => {
  const offer: NormalizedOffer = {
    network: "cj",
    externalId: "1",
    advertiserId: "2",
    advertiserName: "Shop",
    format: "text",
    promotionType: "Coupon",
    title: "20% off",
    description: null,
    code: "SAVE20",
    clickUrl: "https://click.example/1",
    landingUrl: null,
    startsAt: null,
    endsAt: null,
    countries: ["US"],
    raw: { "seven-day-epc": "1.00" },
  };

  it("ignores raw, so daily EPC changes are not changes", () => {
    const hash = offerHash(offer);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(offerHash({ ...offer, raw: { "seven-day-epc": "9.99" } })).toBe(
      hash,
    );
  });

  it("changes when the offer changes", () => {
    expect(offerHash({ ...offer, code: "SAVE25" })).not.toBe(offerHash(offer));
  });
});
