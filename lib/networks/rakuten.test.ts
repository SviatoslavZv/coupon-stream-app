import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  readRakutenToken,
  parseRakutenCoupons,
  parseRakutenMerchants,
  parseRakutenPartnerships,
} from "@/lib/networks/rakuten";

const fixture = (name: string) =>
  readFileSync(join("test", "fixtures", "networks", name), "utf8");

describe("parseRakutenCoupons", () => {
  const page = parseRakutenCoupons(fixture("rakuten-coupons.xml"));

  it("reads every offer and the page count", () => {
    expect(page.offers).toHaveLength(4);
    expect(page.rejected).toEqual([]);
    expect(page.totalPages).toBe(4);
  });

  it("takes the offer id from the click link and the text as the title", () => {
    expect(page.offers[0]).toMatchObject({
      network: "rakuten",
      externalId: "2119648.3",
      advertiserId: "54250",
      advertiserName: "Brixton",
      format: "text",
      promotionType: "Percentage off",
      title:
        "Use Code BRXTN15 for 15% Off Your Order of $125+! One Time User per Customer!",
      description: null,
      code: "BRXTN15",
      landingUrl: null,
      startsAt: "2026-04-15T17:51:00.000Z",
      endsAt: "2032-04-15T07:00:00.000Z",
      countries: ["US"],
    });
  });

  it("leaves the code empty when Rakuten sends none", () => {
    expect(page.offers[1].code).toBeNull();
    expect(page.offers[2].promotionType).toBe("Free Shipping");
  });

  it("gives no country for an unknown Rakuten network", () => {
    const xml = fixture("rakuten-coupons.xml").replaceAll(
      '<network id="1">',
      '<network id="99">',
    );
    expect(parseRakutenCoupons(xml).offers[0].countries).toEqual([]);
  });
});

describe("parseRakutenMerchants", () => {
  it("reads the approved advertisers", () => {
    const partners = parseRakutenMerchants(
      fixture("rakuten-merchants-approved.xml"),
    );
    expect(partners.map((partner) => partner.name)).toEqual([
      "Bloomingdale's",
      "Crazy Shirts",
      "Famous Footwear",
    ]);
    expect(partners[0]).toEqual({
      network: "rakuten",
      advertiserId: "13867",
      name: "Bloomingdale's",
      websiteUrl: null,
    });
  });
});

describe("parseRakutenPartnerships", () => {
  it("reads active partnerships and the total", () => {
    const json: unknown = JSON.parse(fixture("rakuten-partnerships.json"));
    const { partners, total } = parseRakutenPartnerships(json);
    expect(total).toBe(13);
    expect(partners.map((partner) => partner.advertiserId)).toEqual([
      "54250",
      "41342",
    ]);
  });

  it("leaves out advertisers of other Rakuten networks", () => {
    const json: unknown = JSON.parse(
      fixture("rakuten-partnerships.json").replace(
        '"network": 1,',
        '"network": 5,',
      ),
    );
    expect(
      parseRakutenPartnerships(json).partners.map((p) => p.advertiserId),
    ).toEqual(["41342"]);
  });

  it("ignores an answer that is not the expected object", () => {
    expect(parseRakutenPartnerships(null)).toEqual({ partners: [], total: 0 });
  });
});

describe("readRakutenToken", () => {
  it("reads the token and its lifetime", () => {
    expect(readRakutenToken({ access_token: "abc", expires_in: 3600 })).toEqual(
      { accessToken: "abc", expiresInMs: 3_600_000 },
    );
  });

  it("throws without a token", () => {
    expect(() => readRakutenToken({ error: "invalid_client" })).toThrow(
      "no access_token",
    );
  });
});
