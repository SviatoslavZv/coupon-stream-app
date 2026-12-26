import { describe, expect, it } from "vitest";
import { planDayChange } from "@/lib/day-change";

describe("planDayChange", () => {
  it("turns touched stores, categories and brands into page paths", () => {
    const plan = planDayChange(
      [
        { kind: "store", key: "famous-footwear" },
        { kind: "category", key: "Shoes" },
        { kind: "brand", key: "nike" },
        { kind: "store", key: "famous-footwear" },
      ],
      "2026-12-27",
    );
    expect(plan).toEqual({
      paths: ["/brand/nike", "/category/shoes", "/store/famous-footwear"],
      summaries: true,
      everything: false,
    });
  });

  it("rebuilds no pages and no summaries on a quiet day", () => {
    expect(planDayChange([], "2026-12-27")).toEqual({
      paths: [],
      summaries: false,
      everything: false,
    });
  });

  it("skips unknown kinds and empty keys", () => {
    const plan = planDayChange(
      [
        { kind: "guide", key: "x" },
        { kind: "store", key: "" },
      ],
      "2026-12-27",
    );
    expect(plan.paths).toEqual([]);
    expect(plan.summaries).toBe(false);
  });

  it("rebuilds everything on the first day of a month", () => {
    expect(planDayChange([], "2027-01-01").everything).toBe(true);
  });
});
