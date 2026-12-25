import { describe, expect, it } from "vitest";

import { mapStoreSummary, NO_OFFERS_LABEL } from "@/lib/store-summary";

const row = {
  id: "1",
  slug: "famous-footwear",
  name: "Famous Footwear",
  logo_url: "https://www.google.com/s2/favicons?domain=famousfootwear.com",
  offer_count: 3,
  live_labels: ["20% OFF", "UP TO 71% OFF", "FREE SHIPPING"],
  last_modified: "2026-12-24T10:00:00+00:00",
};

describe("mapStoreSummary", () => {
  it("shows the best live offer and the database's count", () => {
    expect(mapStoreSummary(row)).toEqual({
      id: "1",
      slug: "famous-footwear",
      name: "Famous Footwear",
      logoUrl: row.logo_url,
      offerCount: 3,
      bestOffer: "UP TO 71% OFF",
      lastModified: "2026-12-24T10:00:00+00:00",
    });
  });

  it("says so when a store has no live offer", () => {
    expect(
      mapStoreSummary({ ...row, offer_count: 0, live_labels: [] }).bestOffer,
    ).toBe(NO_OFFERS_LABEL);
  });
});
