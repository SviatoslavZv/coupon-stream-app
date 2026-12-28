// lib/click-summary.test.ts

import { describe, expect, it } from "vitest";
import { summarizeClicks } from "@/lib/click-summary";

describe("summarizeClicks", () => {
  it("adds up verdicts, kinds and countries", () => {
    const summary = summarizeClicks([
      { verdict: "human", kind: "coupon", country: "US", clicks: 3 },
      { verdict: "human", kind: "banner", country: "US", clicks: 1 },
      { verdict: "human", kind: "link", country: "CA", clicks: 2 },
      { verdict: "bot", kind: "banner", country: "SG", clicks: 40 },
      { verdict: "not-from-page", kind: "coupon", country: "SG", clicks: 5 },
      { verdict: "not-from-page", kind: "coupon", country: null, clicks: 1 },
      { verdict: "admin", kind: "coupon", country: "UA", clicks: 7 },
      { verdict: "repeat", kind: "coupon", country: "US", clicks: 2 },
    ]);
    // admin: our own clicks, repeat: a second press, both kept out of the total and the countries
    // no-fetch-site counts as stopped: it never reached the network

    expect(summary.total).toBe(52);
    expect(summary.ownClicks).toBe(7);
    expect(summary.repeatClicks).toBe(2);
    expect(summary.byVerdict).toEqual({
      human: 6,
      bot: 40,
      "not-from-page": 6,
      "no-fetch-site": 0,
    });
    expect(summary.humanByKind).toEqual({ coupon: 3, link: 2, banner: 1 });
    expect(summary.humanCountries).toEqual([
      { country: "US", clicks: 4 },
      { country: "CA", clicks: 2 },
    ]);
    expect(summary.stoppedCountries).toEqual([
      { country: "SG", clicks: 45 },
      { country: null, clicks: 1 },
    ]);
  });

  it("keeps only the top countries", () => {
    const rows = ["US", "CA", "GB"].map((country, i) => ({
      verdict: "bot",
      kind: "coupon",
      country,
      clicks: i + 1,
    }));
    expect(
      summarizeClicks(rows, 2).stoppedCountries.map((c) => c.country),
    ).toEqual(["GB", "CA"]);
  });

  it("ignores values it does not know", () => {
    const summary = summarizeClicks([
      { verdict: "alien", kind: "coupon", country: "US", clicks: 9 },
    ]);
    expect(summary.total).toBe(0);
  });
});
