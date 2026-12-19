// lib/product-urls.ts

/** How many product pages one batch may read: a whole guide (12–13 items) fits in one */
export const MAX_PRODUCT_URLS = 15;

/** How many pages are read at the same time: a store is not hit by 15 requests at once */
export const PRODUCT_READ_CONCURRENCY = 5;

/**
 * Runs the task for every item, at most `limit` at a time, and keeps the order of the
 * results. Like Promise.all, but gentle on the sites it reads.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let next = 0;

  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await task(items[index] as T);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
}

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
