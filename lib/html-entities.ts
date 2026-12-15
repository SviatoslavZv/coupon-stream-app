// lib/html-entities.ts

/** The largest Unicode character: a bigger number would make String.fromCodePoint throw */
const MAX_CODE_POINT = 0x10ffff;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

/**
 * Turns HTML entities back into characters: &amp; → &, &#39; and &#x27; → '.
 * Pasted network links and fetched product pages both arrive with them.
 * An entity it doesn't know stays as it is.
 */
export function decodeEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (match, code: string) => {
      if (code[0] === "#") {
        const isHex = code[1].toLowerCase() === "x";
        const value = parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
        return Number.isNaN(value) || value > MAX_CODE_POINT
          ? match
          : String.fromCodePoint(value);
      }
      return NAMED_ENTITIES[code.toLowerCase()] ?? match;
    },
  );
}
