import { describe, expect, it } from "vitest";
import { describeFromIntro } from "@/lib/page-description";
import { DESCRIPTION_LIMIT } from "@/lib/page-snippet";

describe("describeFromIntro", () => {
  it("uses the fallback without an intro", () => {
    expect(describeFromIntro(null, "Fallback")).toBe("Fallback");
    expect(describeFromIntro("  \n ", "Fallback")).toBe("Fallback");
  });

  it("joins lines and drops the plain-text marks", () => {
    expect(describeFromIntro("### Who we are\n\nWe pick deals.", "F")).toBe(
      "Who we are We pick deals.",
    );
  });

  it("cuts a long intro at a word, within the limit", () => {
    const long = "word ".repeat(60);
    const description = describeFromIntro(long, "F");
    expect(description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    expect(description.endsWith("word…")).toBe(true);
  });
});
