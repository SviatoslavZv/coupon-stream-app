// lib/utils.test.ts

import { describe, expect, it } from "vitest";
import {
  couponChangedAt,
  firstHttpsUrl,
  isCouponExpired,
  isCouponLive,
  isCouponStarted,
  isHttpsUrl,
  isoDateInDays,
  laterDate,
  looksLikeLink,
} from "@/lib/utils";

describe("isoDateInDays", () => {
  it("counts days forward and back across a month end", () => {
    const from = new Date("2026-12-31T23:30:00Z");
    expect(isoDateInDays(1, from)).toBe("2027-01-01");
    expect(isoDateInDays(-1, from)).toBe("2026-12-30");
  });

  it("does not change the date it got", () => {
    const from = new Date("2026-12-04T12:00:00Z");
    isoDateInDays(7, from);
    expect(from.toISOString()).toBe("2026-12-04T12:00:00.000Z");
  });
});

describe("isCouponStarted", () => {
  const now = new Date("2026-12-15T00:30:00Z");

  it("treats an empty start date as started", () => {
    expect(isCouponStarted(null, now)).toBe(true);
  });

  it("starts at 00:00 UTC of the start day", () => {
    expect(isCouponStarted("2026-12-15", now)).toBe(true);
    expect(isCouponStarted("2026-12-16", now)).toBe(false);
  });
});

describe("isCouponExpired", () => {
  it("keeps a coupon valid until the end of its expiry day (UTC)", () => {
    expect(
      isCouponExpired("2026-12-15", new Date("2026-12-15T23:59:00Z")),
    ).toBe(false);
    expect(
      isCouponExpired("2026-12-15", new Date("2026-12-16T00:00:00Z")),
    ).toBe(true);
  });

  it("treats a missing expiry date as never expiring", () => {
    expect(isCouponExpired(null)).toBe(false);
  });
});

describe("isCouponLive", () => {
  const now = new Date("2026-12-15T12:00:00Z");

  it("is live between the start day and the end of the expiry day", () => {
    expect(isCouponLive(null, "2026-12-20", now)).toBe(true);
    expect(isCouponLive("2026-12-15", "2026-12-15", now)).toBe(true);
  });

  it("is not live before its start day or after its expiry day", () => {
    expect(isCouponLive("2026-12-16", "2026-12-20", now)).toBe(false);
    expect(isCouponLive(null, "2026-12-14", now)).toBe(false);
  });
});

describe("isHttpsUrl", () => {
  it("accepts a whole https address", () => {
    expect(isHttpsUrl("https://www.kqzyfj.com/click-101847176-15736890")).toBe(
      true,
    );
  });

  it("rejects text after the link, plain http and other text", () => {
    expect(isHttpsUrl("https://brunomarc.com/sale Category")).toBe(false);
    expect(isHttpsUrl("http://brunomarc.com")).toBe(false);
    expect(isHttpsUrl("Take 20% off sitewide")).toBe(false);
    expect(isHttpsUrl("https://")).toBe(false);
    expect(isHttpsUrl(null)).toBe(false);
  });
});

describe("firstHttpsUrl", () => {
  it("skips empty and broken links and takes the first good one", () => {
    expect(
      firstHttpsUrl([
        "https://shop.com/a Category",
        null,
        "https://www.anrdoezrs.net/click-101847176-1",
        "https://shop.com",
      ]),
    ).toBe("https://www.anrdoezrs.net/click-101847176-1");
  });

  it("returns null when no link is good", () => {
    expect(firstHttpsUrl([null, undefined, "not a link"])).toBeNull();
  });
});

describe("laterDate", () => {
  it("picks the later date and survives a missing one", () => {
    expect(laterDate("2026-12-01T10:00:00Z", "2026-12-03T00:00:00Z")).toBe(
      "2026-12-03T00:00:00Z",
    );
    expect(laterDate(null, "2026-12-03T00:00:00Z")).toBe(
      "2026-12-03T00:00:00Z",
    );
    expect(laterDate(undefined, null)).toBeUndefined();
  });
});

describe("couponChangedAt", () => {
  const now = new Date("2026-12-15T06:00:00Z");

  it("uses the start day when the coupon went live after its last edit", () => {
    expect(
      couponChangedAt(
        {
          updated_at: "2026-12-10T12:00:00Z",
          created_at: "2026-12-10T12:00:00Z",
          starts_at: "2026-12-15",
        },
        now,
      ),
    ).toBe("2026-12-15T00:00:00.000Z");
  });

  it("ignores a start day that has not come yet", () => {
    expect(
      couponChangedAt(
        {
          updated_at: "2026-12-10T12:00:00Z",
          created_at: "2026-12-10T12:00:00Z",
          starts_at: "2026-12-20",
        },
        now,
      ),
    ).toBe("2026-12-10T12:00:00Z");
  });
});

describe("looksLikeLink", () => {
  it("spots a web address in a text field", () => {
    expect(looksLikeLink("https://cdn.example.com/photo.jpg")).toBe(true);
    expect(looksLikeLink("  HTTP://example.com")).toBe(true);
  });

  it("leaves real titles alone, even with a link inside", () => {
    expect(looksLikeLink("Leather Belt")).toBe(false);
    expect(looksLikeLink("Belt from https://example.com")).toBe(false);
  });
});
