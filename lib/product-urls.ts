// lib/product-urls.ts

/** How many product pages one batch may read: each one is a request to a store */
export const MAX_PRODUCT_URLS = 10;

export interface ParsedProductUrls {
  /** Unique https addresses, in the order they were pasted */
  urls: string[];
  /** Pieces that are not https addresses, to show the admin what was skipped */
  skipped: string[];
  /** Addresses past the limit */
  overLimit: number;
}

/**
 * Reads a pasted list of product pages: one per line, or separated by spaces.
 * The #anchor is dropped, so the same page pasted twice counts once.
 */
export function parseProductUrls(
  text: string,
  limit = MAX_PRODUCT_URLS,
): ParsedProductUrls {
  const urls: string[] = [];
  const skipped: string[] = [];

  for (const piece of text.split(/\s+/).filter(Boolean)) {
    let url: URL;
    try {
      url = new URL(piece);
    } catch {
      skipped.push(piece);
      continue;
    }
    if (url.protocol !== "https:") {
      skipped.push(piece);
      continue;
    }
    url.hash = "";
    const clean = url.toString();
    if (!urls.includes(clean)) urls.push(clean);
  }

  return {
    urls: urls.slice(0, limit),
    skipped,
    overLimit: Math.max(0, urls.length - limit),
  };
}
