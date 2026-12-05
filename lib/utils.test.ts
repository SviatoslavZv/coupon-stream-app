// lib/utils.test.ts

import { describe, expect, it } from "vitest";
import { isoDateInDays } from "@/lib/utils";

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
