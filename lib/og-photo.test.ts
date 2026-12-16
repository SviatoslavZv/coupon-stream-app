// lib/og-photo.test.ts

import { describe, expect, it, vi } from "vitest";
import { drawableImageType } from "@/lib/og-photo";

// "server-only" throws outside the Next.js server; vi.mock is lifted above the imports
vi.mock("server-only", () => ({}));

describe("drawableImageType", () => {
  it("accepts the formats the renderer can draw, with or without a charset", () => {
    expect(drawableImageType("image/jpeg")).toBe("image/jpeg");
    expect(drawableImageType("image/webp; charset=binary")).toBe("image/webp");
    expect(drawableImageType("IMAGE/PNG")).toBe("image/png");
  });

  it("rejects what it can't draw or what is not an image", () => {
    expect(drawableImageType("image/avif")).toBeNull();
    expect(drawableImageType("text/html")).toBeNull();
    expect(drawableImageType(null)).toBeNull();
  });
});
