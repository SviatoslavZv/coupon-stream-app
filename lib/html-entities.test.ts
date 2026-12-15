// lib/html-entities.test.ts

import { describe, expect, it } from "vitest";
import { decodeEntities } from "@/lib/html-entities";

describe("decodeEntities", () => {
  it("decodes named, decimal and hex entities", () => {
    expect(
      decodeEntities("Men&#39;s &amp; Women&#x27;s &quot;Boots&quot;"),
    ).toBe(`Men's & Women's "Boots"`);
  });

  it("decodes &amp; only once: a link keeps its &amp;lt; text", () => {
    expect(decodeEntities("?a=1&amp;b=2")).toBe("?a=1&b=2");
    expect(decodeEntities("&amp;lt;")).toBe("&lt;");
  });

  it("leaves unknown entities and impossible numbers as they are", () => {
    expect(decodeEntities("&copy; 2026")).toBe("&copy; 2026");
    expect(decodeEntities("&#99999999;")).toBe("&#99999999;");
  });
});
