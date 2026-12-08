// lib/indexnow-payload.ts

// Pure helpers for IndexNow (https://www.indexnow.org): no network, easy to test.

/** Where search engines read our key to check that the URLs really are ours. */
export const INDEXNOW_KEY_PATH = "/indexnow.txt";

/** IndexNow accepts at most this many URLs in one request. */
export const INDEXNOW_MAX_URLS = 10_000;

/** The protocol allows 8 to 128 characters: letters, digits and dashes. */
const KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/;

export function isValidIndexNowKey(key: string | undefined): key is string {
  return key !== undefined && KEY_PATTERN.test(key);
}

export interface PageWithDate {
  url: string;
  lastModified?: string | Date;
}

/**
 * URLs of the pages that changed at or after `since`.
 * Pages without a known date are skipped: we can't tell whether they changed.
 */
export function pickChangedUrls(
  pages: readonly PageWithDate[],
  since: Date,
): string[] {
  return pages
    .filter(
      (page) =>
        page.lastModified !== undefined &&
        new Date(page.lastModified).getTime() >= since.getTime(),
    )
    .map((page) => page.url);
}

export interface IndexNowBody {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

/** The JSON body IndexNow expects. All URLs must be on the site's own host. */
export function buildIndexNowBody(
  siteUrl: string,
  key: string,
  urls: readonly string[],
): IndexNowBody {
  const site = new URL(siteUrl);
  return {
    host: site.host,
    key,
    keyLocation: `${site.origin}${INDEXNOW_KEY_PATH}`,
    urlList: urls
      .filter((url) => new URL(url).host === site.host)
      .slice(0, INDEXNOW_MAX_URLS),
  };
}
