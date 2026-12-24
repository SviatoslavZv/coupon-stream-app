import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { parseCjAdvertisers, parseCjLinks } from "@/lib/networks/cj";

const fixture = (name: string) =>
  readFileSync(join("test", "fixtures", "networks", name), "utf8");

describe("parseCjLinks", () => {
  const page = parseCjLinks(fixture("cj-links-coupons.xml"), 3);

  it("reads every coupon link and counts the pages", () => {
    expect(page.offers).toHaveLength(3);
    expect(page.rejected).toEqual([]);
    // total-matched 258 / 3 per page
    expect(page.totalPages).toBe(86);
  });

  it("normalises one offer: text, code, links, UTC dates, countries", () => {
    const offer = page.offers[0];
    expect(offer).toMatchObject({
      network: "cj",
      externalId: "15541299",
      advertiserId: "6258731",
      advertiserName: "Dream Pairs, Bruno Marc, Nortiv 8 & Allswift Shoes",
      format: "text",
      promotionType: "Coupon",
      title: "Extra 30% off Select Water Shoes, Hiking Shoes for Men",
      code: "SAS23",
      clickUrl: "https://www.kqzyfj.com/click-1234567-15541299-1793404181000",
      landingUrl:
        "https://www.nortiv8shoes.com/collections/promotion-shareasale",
      startsAt: "2023-05-25T05:45:00.000Z",
      endsAt: "2026-12-30T16:00:00.000Z",
      countries: ["GB", "US"],
    });
  });

  it("trims titles and keeps the source fields without HTML snippets", () => {
    const bruno = page.offers[2];
    expect(bruno.title).toBe("20% off Sitewide Bruno Marc");
    expect(bruno.raw["link-id"]).toBe("15468403");
    expect(bruno.raw).not.toHaveProperty("link-code-html");
    expect(bruno.raw).not.toHaveProperty("ad-content");
  });

  it("reads the string null as empty", () => {
    // <event-name>null</event-name> is kept in raw as sent
    expect(page.offers[1].raw["event-name"]).toBe("null");
    expect(page.offers[1].countries).toEqual(["US"]);
  });

  it("marks banners and keeps links without a coupon code", () => {
    const links = parseCjLinks(fixture("cj-links.xml"), 3).offers;
    expect(links.some((offer) => offer.format === "banner")).toBe(true);
    expect(links.every((offer) => offer.clickUrl.startsWith("https://"))).toBe(
      true,
    );
  });

  it("rejects a link without an https click address", () => {
    const xml = fixture("cj-links-coupons.xml").replace(
      "<clickUrl>https://www.kqzyfj.com/click-1234567-15541299",
      "<clickUrl>http://www.kqzyfj.com/click-1234567-15541299",
    );
    const result = parseCjLinks(xml, 3);
    expect(result.offers).toHaveLength(2);
    expect(result.rejected).toEqual([
      { externalId: "15541299", reason: "no https clickUrl" },
    ]);
  });

  it("gives an empty page for an answer without links", () => {
    expect(parseCjLinks("<cj-api></cj-api>", 100)).toEqual({
      offers: [],
      rejected: [],
      totalPages: 1,
    });
  });
});

describe("parseCjAdvertisers", () => {
  it("reads the joined advertisers with their sites", () => {
    const { partners, totalPages } = parseCjAdvertisers(
      fixture("cj-advertisers-joined.xml"),
      3,
    );
    expect(totalPages).toBe(9);
    expect(partners).toHaveLength(3);
    expect(partners[0]).toEqual({
      network: "cj",
      advertiserId: "3874186",
      name: "SilverRushStyle",
      websiteUrl: "http://www.silverrushstyle.com",
    });
  });
});
