// lib/click-log-row.test.ts

import { describe, expect, it } from "vitest";
import { buildClickLogRow, type ClickLogInput } from "@/lib/click-log-row";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

const BASE: ClickLogInput = {
  storeSlug: "bloomingdales",
  target: { kind: "banner" },
  verdict: "human",
  userAgent: IPHONE,
  fetchSite: "same-origin",
  referer: "https://www.couponcreek.com/store/bloomingdales",
  country: "US",
};

describe("buildClickLogRow", () => {
  it("keeps the facts the decision needs", () => {
    expect(buildClickLogRow(BASE)).toEqual({
      store_slug: "bloomingdales",
      kind: "banner",
      verdict: "human",
      country: "US",
      device: "mobile",
      fetch_site: "same-origin",
      has_referer: true,
    });
  });

  it("stores nothing it cannot trust", () => {
    const row = buildClickLogRow({
      ...BASE,
      storeSlug: "x".repeat(300),
      userAgent: null,
      fetchSite: "a".repeat(50),
      referer: "  ",
      country: "XX1",
    });
    expect(row.store_slug).toHaveLength(100);
    expect(row.device).toBe("desktop");
    expect(row.fetch_site).toHaveLength(20);
    expect(row.has_referer).toBe(false);
    expect(row.country).toBeNull();
  });

  it("reads the country without caring about case", () => {
    expect(buildClickLogRow({ ...BASE, country: "de" }).country).toBe("DE");
    expect(buildClickLogRow({ ...BASE, country: null }).country).toBeNull();
  });
});
