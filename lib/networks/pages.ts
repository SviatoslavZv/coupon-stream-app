// lib/networks/pages.ts
//
// Walks a network's pages one by one: page 1 says how many there are, then
// the rest follow with a pause between them, so the import stays under the
// networks' rate limits. A cap stops a runaway answer ("100000 pages").

export interface PageResult<T> {
  items: T[];
  totalPages: number;
}

export interface CollectOptions {
  /** Never more than this many pages in one run */
  maxPages: number;
  /** Pause between two requests */
  delayMs: number;
  sleep: (ms: number) => Promise<void>;
}

export interface Collected<T> {
  items: T[];
  pagesRead: number;
  /** The network had more pages than maxPages: the rest waits for the next run */
  truncated: boolean;
}

export async function collectPages<T>(
  fetchPage: (page: number) => Promise<PageResult<T>>,
  { maxPages, delayMs, sleep }: CollectOptions,
): Promise<Collected<T>> {
  const first = await fetchPage(1);
  const items = [...first.items];
  const lastPage = Math.min(first.totalPages, maxPages);

  for (let page = 2; page <= lastPage; page += 1) {
    await sleep(delayMs);
    // Page count comes from page 1 only: if the list shrinks meanwhile, the
    // last pages are just empty
    const next = await fetchPage(page);
    items.push(...next.items);
  }

  return {
    items,
    pagesRead: Math.max(lastPage, 1),
    truncated: first.totalPages > maxPages,
  };
}
