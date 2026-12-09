import { describe, expect, it } from "vitest";
import { bookmarkletHref } from "@/lib/bookmarklet";

describe("bookmarkletHref", () => {
  it("is a javascript: link whose code is valid JavaScript", () => {
    const href = bookmarkletHref();
    expect(href.startsWith("javascript:")).toBe(true);

    const code = decodeURIComponent(href.slice("javascript:".length));
    // Parsing only: new Function checks the syntax without running the code
    expect(() => new Function(code)).not.toThrow();
  });
});
