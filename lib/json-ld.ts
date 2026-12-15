// lib/json-ld.ts

/**
 * Structured data (JSON-LD) as text for a <script type="application/ld+json"> tag.
 * Every "<" becomes <: a store name or FAQ answer with "</script>" inside
 * can't close the tag and run as HTML. JSON reads < back as "<".
 */
export function safeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
