// lib/schemas/guide-items.test.ts

import { describe, expect, it } from "vitest";
import { AddProductLinksSchema } from "@/lib/schemas/guide-items";
import { TITLE_LOOKS_LIKE_LINK } from "@/lib/schemas/common";

const STORE_ID = "0b8c1b9e-2f4d-4a51-9c3e-7d6a5b4c3d2e";
const GUIDE_ID = "f38b0987-4333-4c22-a88a-84561654c052";

function parseList(product: { title: string; imageUrl: string | null }) {
  return AddProductLinksSchema.safeParse({
    guideId: GUIDE_ID,
    position: "",
    items: JSON.stringify([
      {
        storeId: STORE_ID,
        productUrl: "https://shop.example/belt",
        comment: "A good belt.",
        ...product,
      },
    ]),
  });
}

describe("Add products from links", () => {
  it("accepts a title and an https photo", () => {
    const result = parseList({
      title: "Leather Belt",
      imageUrl: "https://cdn.example/belt.jpg",
    });
    expect(result.success).toBe(true);
  });

  it("refuses swapped Title and Image URL, pointing at the product", () => {
    const result = parseList({
      title: "https://cdn.example/belt.jpg",
      imageUrl: "Leather Belt",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["items", 0, "title"]);
    expect(result.error?.issues[0]?.message).toBe(TITLE_LOOKS_LIKE_LINK);
    expect(
      result.error?.issues.some((issue) => issue.path.at(-1) === "imageUrl"),
    ).toBe(true);
  });
});
