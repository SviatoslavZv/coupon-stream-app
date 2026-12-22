// lib/plain-text.ts

// Our "plain text" format for longer texts written in the admin (guide "How to
// choose", store "About"): no HTML and no Markdown library, just three rules.
//
//   ### Waterproof or water-resistant?      → a subheading
//   Waterproof boots have a sealed…         → a paragraph (lines next to each other
//   …membrane, so slush can't get in.          join into one)
//                                           → an empty line ends a paragraph or a list
//   - Insulation rated for the cold         → list items
//   - A lug sole for ice
//
// The result is data, not HTML: components/ui/PlainText.tsx shows each block as
// a React element, so any "<" or "&" in the text is shown as a character and can
// never become markup.

export type PlainTextBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] };

const HEADING_PREFIX = "### ";
const LIST_PREFIX = "- ";

/** "### Fit" or a bare "###" (the line is trimmed, so its space is gone) */
function hasMarker(line: string, prefix: string): boolean {
  return line.startsWith(prefix) || line === prefix.trim();
}

export function parsePlainText(text: string): PlainTextBlock[] {
  const blocks: PlainTextBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  function flushParagraph() {
    if (paragraph.length > 0) {
      blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
      paragraph = [];
    }
  }

  function flushList() {
    if (list.length > 0) {
      blocks.push({ kind: "list", items: list });
      list = [];
    }
  }

  for (const rawLine of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();

    if (line === "") {
      flushParagraph();
      flushList();
    } else if (hasMarker(line, HEADING_PREFIX)) {
      flushParagraph();
      flushList();
      const heading = line.slice(HEADING_PREFIX.trim().length).trim();
      if (heading) blocks.push({ kind: "heading", text: heading });
    } else if (hasMarker(line, LIST_PREFIX)) {
      flushParagraph();
      const item = line.slice(LIST_PREFIX.trim().length).trim();
      if (item) list.push(item);
    } else {
      flushList();
      paragraph.push(line);
    }
  }

  flushParagraph();
  flushList();
  return blocks;
}
