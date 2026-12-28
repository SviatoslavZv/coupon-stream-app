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

  it("keeps whole sentences that fit together", () => {
    const first = "A".repeat(70) + ".";
    const second = "B".repeat(70) + "!";
    const third = "C".repeat(70) + "?";
    expect(describeFromIntro(`${first} ${second} ${third}`, "F")).toBe(
      `${first} ${second}`,
    );
  });

  it("stops before a second sentence that does not fit", () => {
    const first = "We list offers from official sources only.";
    const second = "x".repeat(DESCRIPTION_LIMIT) + ".";
    expect(describeFromIntro(`${first} ${second}`, "F")).toBe(first);
  });

  it("cuts a first sentence that is too long at a word", () => {
    const long = "word ".repeat(60);
    const description = describeFromIntro(long, "F");
    expect(description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    expect(description.endsWith("word…")).toBe(true);
  });
});
