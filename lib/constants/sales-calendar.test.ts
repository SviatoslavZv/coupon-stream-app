// lib/constants/sales-calendar.test.ts

import { describe, expect, it } from "vitest";
import { SALES_CALENDAR } from "@/lib/constants/sales-calendar";
import { CATEGORIES } from "@/lib/constants/taxonomy";

const CATEGORY_PREFIX = "/category/";

describe("SALES_CALENDAR", () => {
  it("gives every event its own slug: guides store it as their event", () => {
    const slugs = SALES_CALENDAR.map((event) => event.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("links each event to a category that exists", () => {
    const categories = new Set<string>(
      CATEGORIES.map((category) => category.slug),
    );
    for (const event of SALES_CALENDAR) {
      if (!event.linkHref.startsWith(CATEGORY_PREFIX)) continue;
      expect(categories, event.slug).toContain(
        event.linkHref.slice(CATEGORY_PREFIX.length),
      );
    }
  });
});
