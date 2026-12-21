// lib/pins.ts

// The rules of Pinterest pin images (app/pins/[slug]/[variant]/route.tsx):
// the size, the variants and the query that lets one guide give many fresh pins.
// Pure functions only, so the same rules serve the route, the admin and the tests.

import { z } from "zod";

/** Pinterest recommends 2:3; 1000×1500 is its own example size. */
export const PIN_SIZE = { width: 1000, height: 1500 } as const;

export const PIN_VARIANTS = ["collage", "hero"] as const;
export type PinVariant = (typeof PIN_VARIANTS)[number];

/**
 * The address ends in .png: Pinterest's bulk upload expects a Media URL that
 * links to the file itself, and "file.png?query" still ends the path in .png.
 */
export const PIN_FILE_EXTENSION = ".png";

/** How many product photos each variant shows */
export const PIN_PHOTO_COUNT: Record<PinVariant, number> = {
  collage: 4,
  hero: 1,
};

export const PIN_TEXT_LIMITS = { title: 60, sub: 80, tag: 24 } as const;

/**
 * The version of the pin design. Every address the admin copies carries it as ?v=,
 * so after a design change Pinterest, the CDN and browsers fetch a new picture
 * instead of keeping the old one (PIN_CACHE_CONTROL). Raise it with every change
 * to components/seo/PinImage.tsx. Pins already published keep their own copy.
 */
export const PIN_DESIGN_VERSION = "2";

/** The address of a pin picture: /pins/<slug>/<variant>.png?v=<design>, plus an optional query */
export function pinImagePath(
  slug: string,
  variant: PinVariant,
  query: Record<string, string> = {},
): string {
  const search = new URLSearchParams({
    v: PIN_DESIGN_VERSION,
    ...query,
  }).toString();
  return `/pins/${slug}/${variant}${PIN_FILE_EXTENSION}?${search}`;
}

/** How many store names the text pin lists */
export const PIN_STORE_LIMIT = 4;

/**
 * The stores of a guide's products, in the order they first appear, each once.
 * The text pin (no photos) shows them, so it still says what is inside.
 */
export function guideStoreNames(
  stores: readonly { name: string }[],
  limit: number = PIN_STORE_LIMIT,
): string[] {
  const names: string[] = [];
  for (const { name } of stores) {
    const trimmed = name.trim();
    if (trimmed && !names.includes(trimmed)) names.push(trimmed);
    if (names.length === limit) break;
  }
  return names;
}

/**
 * The page a pin leads to: the guide, marked as Pinterest traffic, so analytics
 * show which guides Pinterest brings visitors to. The canonical address of the
 * guide has no query, so search engines still see one page.
 */
export function pinDestinationUrl(siteUrl: string, slug: string): string {
  const query = new URLSearchParams({
    utm_source: "pinterest",
    utm_medium: "social",
    utm_campaign: slug,
  });
  return `${siteUrl}/guides/${slug}?${query.toString()}`;
}

/** "collage.png" → "collage"; anything else → null (the route answers 404). */
export function parsePinVariant(segment: string): PinVariant | null {
  if (!segment.endsWith(PIN_FILE_EXTENSION)) return null;
  const name = segment.slice(0, -PIN_FILE_EXTENSION.length);
  return PIN_VARIANTS.find((variant) => variant === name) ?? null;
}

/**
 * Letters of any language, digits, spaces and everyday punctuation. Anything else
 * (emoji, control characters, HTML) makes the text invalid: the pin then uses the
 * guide's own title instead, so a strange address can't draw strange text.
 */
const PIN_TEXT_PATTERN = /^[\p{L}\p{N} .,!?'’"“”&%$€£+\-–—:;()/#@]+$/u;

/** Trimmed, single-spaced text within the limit, or undefined when it doesn't fit the rules */
function pinText(max: number) {
  return z
    .string()
    .transform((value) => value.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1).max(max).regex(PIN_TEXT_PATTERN))
    .optional()
    .catch(undefined);
}

/** "1,3,3,abc,7" → [1, 3, 7]: whole numbers from 1, no repeats, at most `max` */
export function parseItemNumbers(value: string, max: number): number[] {
  const numbers: number[] = [];
  for (const part of value.split(",")) {
    const text = part.trim();
    if (!/^\d+$/.test(text)) continue;
    const number = Number(text);
    if (number < 1 || numbers.includes(number)) continue;
    numbers.push(number);
    if (numbers.length === max) break;
  }
  return numbers;
}

/**
 * The query of a pin address. Every field is optional and forgiving: a wrong value
 * is dropped, never an error, so a pin always comes out. Unknown keys such as ?v=2
 * (a new address for Pinterest to fetch again) are simply ignored.
 */
export const PinQuerySchema = z.object({
  title: pinText(PIN_TEXT_LIMITS.title),
  sub: pinText(PIN_TEXT_LIMITS.sub),
  tag: pinText(PIN_TEXT_LIMITS.tag).transform((tag) => tag?.toUpperCase()),
  items: z
    .string()
    .transform((value) => parseItemNumbers(value, PIN_PHOTO_COUNT.collage))
    .transform((numbers) => (numbers.length > 0 ? numbers : undefined))
    .optional()
    .catch(undefined),
  item: z.coerce.number().int().min(1).optional().catch(undefined),
});

export type PinQuery = z.infer<typeof PinQuerySchema>;

/** The search params of a request as the schema reads them: the first value of each key */
export function readPinQuery(params: URLSearchParams): PinQuery {
  return PinQuerySchema.parse(Object.fromEntries(params));
}

/**
 * Which items the variant asks for, numbered as visitors see them (1 = first):
 * collage uses ?items=, hero uses ?item=; null means "pick the first that load".
 */
export function requestedItems(
  variant: PinVariant,
  query: PinQuery,
): number[] | null {
  if (variant === "collage") return query.items ?? null;
  return query.item ? [query.item] : null;
}

/**
 * The title size: as large as the length allows, and readable on a phone
 * (three lines at most). Without photos the title is the whole picture: larger.
 */
export function pinTitleFontSize(title: string, hasPhotos: boolean): number {
  // A guide's own title can be longer than ?title= allows: one more step for it
  const base =
    title.length <= 24
      ? 84
      : title.length <= 40
        ? 74
        : title.length <= 60
          ? 64
          : 56;
  return hasPhotos ? base : base + 12;
}

/**
 * A pin changes only when its guide changes. The CDN keeps each address (query
 * included) for a day and then serves the old picture for a week while it draws
 * the new one in the background, so the image is drawn about once a day at most.
 * Browsers keep it for an hour. A new ?v= is a new address: drawn at once.
 */
export const PIN_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

/** "No such pin" is cached too, so a wrong address doesn't start the function again and again */
export const PIN_NOT_FOUND_CACHE_CONTROL = "public, max-age=300, s-maxage=3600";
