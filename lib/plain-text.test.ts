// lib/plain-text.test.ts

import { describe, expect, it } from "vitest";
import { parsePlainText } from "@/lib/plain-text";

describe("parsePlainText", () => {
  it("reads headings, paragraphs and lists", () => {
    const text = [
      "### Waterproof or water-resistant?",
      "Waterproof boots have a sealed membrane,",
      "so slush can't get in.",
      "",
      "Look for:",
      "- Insulation rated for the cold",
      "- A lug sole for ice",
      "",
      "### Fit",
      "Size up half a size for thick socks.",
    ].join("\n");

    expect(parsePlainText(text)).toEqual([
      { kind: "heading", text: "Waterproof or water-resistant?" },
      {
        kind: "paragraph",
        text: "Waterproof boots have a sealed membrane, so slush can't get in.",
      },
      { kind: "paragraph", text: "Look for:" },
      {
        kind: "list",
        items: ["Insulation rated for the cold", "A lug sole for ice"],
      },
      { kind: "heading", text: "Fit" },
      { kind: "paragraph", text: "Size up half a size for thick socks." },
    ]);
  });

  it("keeps markup as plain characters", () => {
    expect(parsePlainText("<b>Bold</b> & <script>x</script>")).toEqual([
      { kind: "paragraph", text: "<b>Bold</b> & <script>x</script>" },
    ]);
  });

  it("handles Windows line ends, extra spaces and empty markers", () => {
    expect(
      parsePlainText("  First line  \r\n\r\n\r\n###   \r\n-  \r\n  Second  "),
    ).toEqual([
      { kind: "paragraph", text: "First line" },
      { kind: "paragraph", text: "Second" },
    ]);
  });

  it("only treats the exact markers as markers", () => {
    expect(parsePlainText("##Not a heading\n-not a list")).toEqual([
      { kind: "paragraph", text: "##Not a heading -not a list" },
    ]);
  });

  it("gives nothing for empty text", () => {
    expect(parsePlainText("")).toEqual([]);
    expect(parsePlainText(" \n \n ")).toEqual([]);
  });
});
