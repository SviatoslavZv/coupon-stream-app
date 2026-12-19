// lib/utils.ts

export function slugify(value: string): string {
  return (
    value
      // "Lancôme" → "Lancome": split letters from accents, then drop the accents
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
  );
}

export function extractDomain(url: string): string | null {
  try {
    const withProtocol = url.startsWith("http") ? url : `https://${url}`;
    return new URL(withProtocol).hostname;
  } catch {
    return null;
  }
}

/**
 * https://, then no spaces to the end. The same rule as the CHECK constraints
 * on address columns in the database (migration 20261214170000).
 */
const HTTPS_URL_PATTERN = /^https:\/\/\S+$/;

/** True for a whole https address: no spaces, no text around it, and the browser can read it. */
export function isHttpsUrl(value: string | null | undefined): value is string {
  return (
    typeof value === "string" &&
    HTTPS_URL_PATTERN.test(value) &&
    URL.canParse(value)
  );
}

/** True when the text starts like a web address: a sign that two fields were swapped. */
export function looksLikeLink(text: string): boolean {
  return /^\s*https?:\/\//i.test(text);
}

/** The first good https address of the list, or null when none is good. */
export function firstHttpsUrl(
  candidates: readonly (string | null | undefined)[],
): string | null {
  return candidates.find(isHttpsUrl) ?? null;
}

export function faviconUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

export function isCouponExpired(
  expiresAt?: string | null,
  now: Date = new Date(),
): boolean {
  if (!expiresAt) return false;

  // The date is stored without a time, so by default JS reads it
  // as the start of the day (00:00 UTC). The coupon must stay valid
  // for the whole day, so we move the cutoff to the end of the day
  // (23:59:59.999 UTC) instead of its start.
  const expiryDate = new Date(expiresAt);
  if (isNaN(expiryDate.getTime())) return false;

  expiryDate.setUTCHours(23, 59, 59, 999);
  return expiryDate.getTime() < now.getTime();
}

/**
 * True when a coupon's offer has begun: no start date, or the start day (UTC) has come.
 * Days count in UTC like the expiry date: networks start offers at 00:00 GMT.
 */
export function isCouponStarted(
  startsAt?: string | null,
  now: Date = new Date(),
): boolean {
  if (!startsAt) return true;

  const startDate = new Date(startsAt);
  if (isNaN(startDate.getTime())) return true;

  return startDate.getTime() <= now.getTime();
}

/**
 * True when a coupon is live on the site: started and not expired.
 * The one place that decides it: pages, the sitemap and the admin all ask here.
 * Takes the two dates, not a coupon, so it fits database rows (starts_at) and app objects (startsAt) alike.
 */
export function isCouponLive(
  startsAt: string | null | undefined,
  expiresAt: string | null | undefined,
  now: Date = new Date(),
): boolean {
  return isCouponStarted(startsAt, now) && !isCouponExpired(expiresAt, now);
}

/** The later of two dates (ISO strings); undefined only when both are missing. */
export function laterDate(
  a: string | null | undefined,
  b: string | null | undefined,
): string | undefined {
  if (!a) return b ?? undefined;
  if (!b) return a;
  return new Date(a) > new Date(b) ? a : b;
}

/**
 * When a coupon last changed what a page shows: its last edit, or its start day
 * if that came later (a coupon that went live today changes the page today,
 * though nobody edited it). Feeds the sitemap and IndexNow.
 */
export function couponChangedAt(
  row: {
    updated_at: string | null;
    created_at: string | null;
    starts_at: string | null;
  },
  now: Date = new Date(),
): string | undefined {
  const edited = row.updated_at ?? row.created_at;
  const started =
    row.starts_at && isCouponStarted(row.starts_at, now)
      ? new Date(row.starts_at).toISOString()
      : null;
  return laterDate(edited, started);
}

export function truncateAtWord(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;

  const lastSpace = clean.lastIndexOf(" ", maxLength);
  const cutAt = lastSpace > 0 ? lastSpace : maxLength;
  return `${clean.slice(0, cutAt)}…`;
}

export function formatLongDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isoDateInDays(days: number, from: Date = new Date()): string {
  const date = new Date(from.getTime());
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function daysSince(iso: string, now: Date = new Date()): number {
  const diffMs = now.getTime() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diffMs / MS_PER_DAY));
}

/** "2026-07" or a full date → "July 2026". UTC, so the month does not shift with the time zone. */
export function formatMonthYear(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** True when every word of the query appears somewhere in the text, in any order and any case. */
export function matchesAllWords(text: string, query: string): boolean {
  const haystack = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

/** "1 model", "3 models": the count with the right word form. */
export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/**
 * True when the value is one of the allowed values, and tells TypeScript so.
 * Use it for text columns that the database limits with a CHECK constraint: the generated types only say "string".
 */
export function isOneOf<T extends string>(
  allowed: readonly T[],
  value: string,
): value is T {
  return allowed.some((item) => item === value);
}

/** Words separated by spaces or line breaks */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
