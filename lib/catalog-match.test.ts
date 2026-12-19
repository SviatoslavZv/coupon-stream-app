// lib/catalog-match.test.ts

import { describe, expect, it } from "vitest";
import { differsFromSaved } from "@/lib/catalog-match";

const SAVED = { title: "Leather Belt", imageUrl: "https://x.com/belt.jpg" };

describe("differsFromSaved", () => {
  it("is false when the same card is typed again", () => {
    expect(differsFromSaved(SAVED, { ...SAVED, title: " Leather Belt " })).toBe(
      false,
    );
  });

  it("is true when the title is different", () => {
    expect(
      differsFromSaved(SAVED, { ...SAVED, title: "Leather Belt, Black" }),
    ).toBe(true);
  });

  it("is true when another photo is typed", () => {
    expect(
      differsFromSaved(SAVED, {
        ...SAVED,
        imageUrl: "https://x.com/other.jpg",
      }),
    ).toBe(true);
  });

  it("does not count other size settings of the same photo as a change", () => {
    const saved = {
      ...SAVED,
      imageUrl: "https://x.com/belt.jpg?wid=800&qlt=90",
    };
    expect(
      differsFromSaved(saved, {
        ...saved,
        imageUrl: "https://x.com/belt.jpg?wid=1200&fmt=webp",
      }),
    ).toBe(false);
  });

  it("does not count an empty photo field as a change", () => {
    expect(differsFromSaved(SAVED, { ...SAVED, imageUrl: null })).toBe(false);
  });
});
