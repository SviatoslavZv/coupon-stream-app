// lib/network-offer.ts

import {
  extractDestinationUrl,
  extractNetworkLinkId,
  findStoreByPage,
  type StoreWithSite,
} from "@/lib/network-links";
import { escapeRegExp, extractDomain, isoDateInDays } from "@/lib/utils";

/** What we could read from an offer card pasted from Rakuten or CJ. Every field may be missing. */
export interface ParsedOffer {
  network: "rakuten" | "cj" | null;
  /** The advertiser name as the network shows it (one CJ advertiser can cover several stores) */
  storeName: string | null;
  /** The page the link leads to, shown on CJ cards: the surest way to tell the store */
  destinationUrl: string | null;
  linkId: string | null;
  affiliateLink: string | null;
  /** The offer text, cleaned of "Ends 12/16." and shouting like "LIMITED TIME DEAL!" */
  text: string | null;
  startsOn: string | null;
  /** End date minus one day (our rule for network end times), YYYY-MM-DD */
  expiresAt: string | null;
  discountLabel: string | null;
  code: string | null;
  brand: string | null;
  /** Things the admin must look at before saving */
  warnings: string[];
}

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

/** The few HTML entities networks put into link text */
function decodeEntities(text: string): string {
  return text
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** "Dec 17, 2026 6:00 GMT", "31-Dec-2026" or "12/17/2026" → a UTC date, or null */
function parseNetworkDate(value: string): Date | null {
  const dashed = value.match(/(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  if (dashed) {
    const month = MONTHS[dashed[2].toLowerCase()];
    if (month === undefined) return null;
    return new Date(Date.UTC(Number(dashed[3]), month, Number(dashed[1])));
  }
  const named = value.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),\s*(\d{4})/);
  if (named) {
    const month = MONTHS[named[1].toLowerCase()];
    if (month === undefined) return null;
    return new Date(Date.UTC(Number(named[3]), month, Number(named[2])));
  }
  const numeric = value.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (numeric) {
    return new Date(
      Date.UTC(Number(numeric[3]), Number(numeric[1]) - 1, Number(numeric[2])),
    );
  }
  return null;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The line right after a label line ("Start", "End"), or the rest of the same line */
function valueAfterLabel(lines: string[], label: RegExp): string | null {
  const index = lines.findIndex((line) => label.test(line));
  if (index === -1) return null;
  const sameLine = lines[index].replace(label, "").trim();
  return sameLine || lines[index + 1] || null;
}

/** Drop the end date and the shouting networks add, so the text reads as a title */
function cleanOfferText(text: string): string {
  return (
    text
      // "Sachin Babi | Merry Sale - 30% Off": the first part is just the store name
      .replace(/^[^|\d%$]+\|\s*/, "")
      .replace(/^(?:[A-Z][A-Z' ]+!\s*)+/, "")
      .replace(
        /\s*(?:Offer\s+)?(?:Ends|Valid (?:to|through|until))\s+[\d/]+\.?\s*$/i,
        "",
      )
      // Our rule: the code never goes into the title or description
      .replace(/\s*[,，;]?\s*(?:use|with|enter)\s+(?:promo\s+)?code\b.*$/i, "")
      // "… | Code: MERRY30" without "use" or "with" in front
      .replace(/\s*[|,;]?\s*\bcode:\s*[A-Za-z0-9]{3,20}\b.*$/i, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/** "Take 25% off" → "25% OFF", "up to 60% off" → "UP TO 60% OFF", "up to $150 off" → "UP TO $150 OFF" */
export function guessDiscountLabel(text: string): string | null {
  // "Buy one, get one 50% off" is 50% off the second item only, not 50% off everything
  if (/buy one,? get one|\bbogo\b/i.test(text)) {
    const second = text.match(/(\d{1,2})%\s*off/i)?.[1];
    return second ? `BOGO ${second}% OFF` : "BOGO";
  }
  const percent = text.match(
    /(up to\s+|additional\s+|extra\s+)?(\d{1,2})%(\s*off)?/i,
  );
  // "Save 30% on…" is a discount too
  const savesPercent =
    /\b(?:save|take|get|enjoy)\s+(?:an?\s+)?(?:up to\s+)?\d{1,2}%/i.test(text);
  // "30% back in rewards" is points, not a discount
  const isRewards = /\d{1,2}%\s*back\b/i.test(text);
  if (percent && !isRewards && (percent[1] || percent[3] || savesPercent)) {
    const prefix = percent[1]?.trim().toLowerCase();
    if (prefix === "up to") return `UP TO ${percent[2]}% OFF`;
    if (prefix) return `EXTRA ${percent[2]}% OFF`;
    return `${percent[2]}% OFF`;
  }
  const amount = text.match(/(up to\s+)?\$(\d[\d,]*)\s*off/i);
  if (amount) {
    return amount[1] ? `UP TO $${amount[2]} OFF` : `$${amount[2]} OFF`;
  }
  if (/free shipping/i.test(text)) return "FREE SHIPPING";
  return null;
}

/** "Now $342 (Reg $570)" → both prices, or null when the text has no such pair */
export function pricesFromText(
  text: string,
): { now: number; regular: number } | null {
  const now = text.match(/(?:now|for)\s+\$(\d[\d,]*(?:\.\d{2})?)/i)?.[1];
  const regular = text.match(/\breg\.?\s+\$(\d[\d,]*(?:\.\d{2})?)/i)?.[1];
  if (!now || !regular) return null;
  const prices = {
    now: Number(now.replace(/,/g, "")),
    regular: Number(regular.replace(/,/g, "")),
  };
  return prices.regular > prices.now && prices.now > 0 ? prices : null;
}

/** "use code SAVE20" / "Code: n2580" → the code; plain words like "no code needed" are ignored */
export function findCouponCode(text: string): string | null {
  const match = text.match(/\bcode[:\s]+([A-Za-z0-9]{3,20})\b/i);
  if (!match) return null;
  const code = match[1];
  // A real code has a digit or is written in capitals
  return /\d/.test(code) || code === code.toUpperCase()
    ? code.toUpperCase()
    : null;
}

// "Schedule: 25-Nov-2026 to 10-Dec-2026". Some cards show "Available:" instead,
// with "to 7-Dec-2026" on the next line, and the details add times: "9:00 PM UTC"
const CJ_PERIOD_PATTERN =
  /^(?:Schedule|Available):?\s*(\d{1,2}-[A-Za-z]{3}-\d{4})[^\n]*?\s*to\s+(\d{1,2}-[A-Za-z]{3}-\d{4})/im;

/**
 * A CJ card starts with the link ID, then "Advertiser name (account ID)",
 * then the link name, then (usually) the page the link leads to.
 */
function readCjCard(lines: string[]): {
  linkId: string | null;
  advertiser: string | null;
  linkName: string | null;
  destinationUrl: string | null;
  code: string | null;
  period: { start: string; end: string } | null;
} {
  const advertiserIndex = lines.findIndex((line) =>
    /\(\d{5,}\)\s*$/.test(line),
  );
  const advertiser =
    advertiserIndex >= 0
      ? lines[advertiserIndex].replace(/\s*\(\d+\)\s*$/, "")
      : null;
  const linkName =
    advertiserIndex >= 0 ? (lines[advertiserIndex + 1] ?? null) : null;
  const destinationUrl =
    lines.find((line) => /^https?:\/\/\S+$/.test(line)) ?? null;
  const period = lines.join("\n").match(CJ_PERIOD_PATTERN);

  return {
    linkId: lines[0] && /^\d+$/.test(lines[0]) ? lines[0] : null,
    advertiser,
    linkName,
    destinationUrl,
    code: lines.join("\n").match(/^Coupon Code\s+(\S+)/im)?.[1] ?? null,
    period: period ? { start: period[1], end: period[2] } : null,
  };
}

/** The longest brand name that appears in the text as a whole word, skipping the store's own name */
export function findBrand(
  text: string,
  brandLabels: readonly string[],
  storeName: string | null,
): string | null {
  const store = storeName?.toLowerCase() ?? "";
  const found = brandLabels
    .filter((label) => label.toLowerCase() !== store)
    .filter((label) =>
      new RegExp(`(^|[^A-Za-z])${escapeRegExp(label)}([^A-Za-z]|$)`, "i").test(
        text,
      ),
    )
    .sort((a, b) => b.length - a.length);
  return found[0] ?? null;
}

/**
 * Reads an offer card copied from Rakuten Links (card text + "Get link" HTML)
 * or a CJ link. Only reads text: nothing is fetched, nothing is saved.
 */
export function parseNetworkOffer(
  pasted: string,
  brandLabels: readonly string[],
  today: Date = new Date(),
): ParsedOffer {
  const warnings: string[] = [];
  const href = pasted.match(/href="([^"]+)"/i)?.[1];
  const anchorText = pasted.match(/<a\b[^>]*>([\s\S]*?)<\/a>/i)?.[1];
  const affiliateLink = href ? decodeEntities(href) : null;

  // Card text = everything before the HTML
  const cardText = pasted.split(/<a\b/i)[0];
  const lines = cardText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const network = affiliateLink?.includes("linksynergy.com")
    ? "rakuten"
    : affiliateLink && /\/click-\d+-\d+/.test(affiliateLink)
      ? "cj"
      : null;

  const cj = network === "cj" ? readCjCard(lines) : null;

  // Rakuten: offerid=1608634.36 → 36 (program ID.link ID); CJ: click-101847176-17402190 → 17402190
  const linkIdInLink = affiliateLink
    ? (extractNetworkLinkId(affiliateLink)?.split(".").pop() ?? null)
    : null;
  const cardLinkId =
    cj?.linkId ?? cardText.match(/Link ID:\s*(\d+)/i)?.[1] ?? null;
  const linkId = cardLinkId ?? linkIdInLink;
  const midIndex = lines.findIndex((line) => /^MID\s+\d+/i.test(line));
  const storeName = cj
    ? cj.advertiser
    : midIndex > 0
      ? lines[midIndex - 1]
      : null;

  if (!affiliateLink) {
    warnings.push('No link found: paste the HTML from "Get link" as well.');
  } else if (!affiliateLink.startsWith("https://")) {
    warnings.push("The link does not start with https://.");
  }

  // The adidas/Vans mix-up: the HTML belongs to another card
  if (cardLinkId && linkIdInLink && cardLinkId !== linkIdInLink) {
    warnings.push(
      `The link is for Link ID ${linkIdInLink}, but the card is Link ID ${cardLinkId}. Copy "Get link" from this card.`,
    );
  }

  // CJ link text is often just "Get Up to 40% off": the link name on the card says more
  const rawText =
    cj?.linkName ?? (anchorText ? decodeEntities(anchorText) : null);
  const text = rawText ? cleanOfferText(rawText) : null;

  // CJ: "Schedule 6-Nov-2026 to 31-Dec-2026"; Rakuten: "Start" and "End" lines
  const startValue = cj?.period?.start ?? valueAfterLabel(lines, /^Start\b:?/i);
  const endValue =
    cj?.period?.end ?? valueAfterLabel(lines, /^(End|Expires|Valid to)\b:?/i);
  const startDate = startValue ? parseNetworkDate(startValue) : null;
  const endDate = endValue ? parseNetworkDate(endValue) : null;

  const todayIso = toIsoDate(today);
  const startsOn = startDate ? toIsoDate(startDate) : null;
  const expiresAt = endDate ? isoDateInDays(-1, endDate) : null;

  if (startsOn && startsOn > todayIso) {
    warnings.push(
      `Starts on ${startsOn}: Starts At is filled in, the coupon goes live on the site that day by itself.`,
    );
  }
  if (!endDate) {
    warnings.push(
      endValue && /auto-renew/i.test(endValue)
        ? "No end date (auto-renew): choose the expiry yourself."
        : "No end date found: choose the expiry yourself.",
    );
  } else if (expiresAt && expiresAt < todayIso) {
    warnings.push("This offer has already ended.");
  }

  const discountLabel = text ? guessDiscountLabel(text) : null;
  if (text && !discountLabel) {
    warnings.push("No discount found in the text: is this a real offer?");
  }

  // The Fendi case: "48% off … Now $342 (Reg $570)" is really 40% off,
  // so the label shows the dollar amount, which follows from the store's own prices
  let label = discountLabel;
  const statedPercent = text?.match(/(\d{1,2})%/)?.[1];
  const prices = text ? pricesFromText(text) : null;
  if (statedPercent && prices) {
    const realPercent = Math.round((1 - prices.now / prices.regular) * 100);
    if (Math.abs(Number(statedPercent) - realPercent) > 2) {
      label = `$${Math.round(prices.regular - prices.now).toLocaleString("en-US")} OFF`;
      warnings.push(
        `The text says ${statedPercent}% off, but its prices give ${realPercent}%. The label uses the dollar amount; do not repeat the percent.`,
      );
    }
  }

  return {
    network,
    storeName,
    // CJ cards show the page; Rakuten and CJ deep links carry it inside the link
    destinationUrl:
      cj?.destinationUrl ??
      (affiliateLink ? extractDestinationUrl(affiliateLink) : null),
    linkId,
    affiliateLink,
    text,
    startsOn,
    expiresAt,
    discountLabel: label,
    code: cj?.code ?? (rawText ? findCouponCode(rawText) : null),
    brand: text ? findBrand(text, brandLabels, storeName) : null,
    warnings,
  };
}

/** "Bloomingdale's" and "bloomingdales" are the same store */
function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Any store with a name and (maybe) a site */
export interface NamedStore extends StoreWithSite {
  name: string;
}

/**
 * Which of our stores the offer is for. First the store whose site the link leads to
 * (one CJ advertiser can cover several of our stores), then a store name found in
 * the page address, the offer text or the advertiser name. The longest name wins.
 */
export function findOfferStore<T extends NamedStore>(
  offer: ParsedOffer,
  stores: readonly T[],
): T | undefined {
  if (offer.destinationUrl) {
    const bySite = findStoreByPage(offer.destinationUrl, stores);
    if (bySite) return bySite;
  }

  // A broken address gives no host instead of throwing: the name search below still runs
  const host = offer.destinationUrl
    ? (extractDomain(offer.destinationUrl) ?? "")
    : "";
  const byLongestName = [...stores].sort(
    (a, b) => b.name.length - a.name.length,
  );

  for (const place of [host, offer.text, offer.storeName]) {
    if (!place) continue;
    const normalized = normalizeName(place);
    const store = byLongestName.find((option) =>
      normalized.includes(normalizeName(option.name)),
    );
    if (store) return store;
  }
  return undefined;
}
