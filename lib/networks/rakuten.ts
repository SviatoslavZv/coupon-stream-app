// lib/networks/rakuten.ts
//
// Rakuten answers → our shapes. Coupon API 1.0 (XML) gives offers; Link
// Locator (XML) and Partnerships v1 (JSON) give the advertisers that approved
// us. Only reads text: the requests live in the Rakuten client.

import {
  attr,
  child,
  children,
  isNode,
  parseXml,
  text,
  textFields,
  wholeNumber,
  type XmlNode,
} from "@/lib/networks/xml";
import {
  OFFER_LIMITS,
  clip,
  httpsOrNull,
  isoOrNull,
} from "@/lib/networks/normalize";
import type {
  NetworkPartner,
  NormalizedOffer,
  OfferPage,
  RejectedRecord,
} from "@/lib/networks/types";

/**
 * Rakuten network ids → the country the offers are for. Only the one seen in
 * our answers: an unknown network gives no country, and the rules send such
 * offers to review instead of guessing.
 */
const NETWORK_COUNTRIES: Readonly<Record<string, string>> = { "1": "US" };

/** The offer id lives only in the click link: …&offerid=2119648.3&… */
function offerIdFromClickUrl(clickUrl: string): string | null {
  try {
    return new URL(clickUrl).searchParams.get("offerid");
  } catch {
    return null;
  }
}

/** <promotiontypes><promotiontype id="11">Percentage off</promotiontype>… → "Percentage off" */
function firstPromotionType(link: XmlNode): string | null {
  const types = child(link, "promotiontypes");
  if (!types) return null;
  const value = types["promotiontype"];
  const first = Array.isArray(value) ? value[0] : value;
  if (typeof first === "string") return first.trim() || null;
  return isNode(first) && typeof first["#text"] === "string"
    ? first["#text"].trim() || null
    : null;
}

function readRakutenLink(
  link: XmlNode,
): { offer: NormalizedOffer } | { rejected: RejectedRecord } {
  const clickUrl = httpsOrNull(text(link, "clickurl"));
  const externalId = clip(
    clickUrl ? offerIdFromClickUrl(clickUrl) : null,
    OFFER_LIMITS.externalId,
  );
  const advertiserId = clip(
    text(link, "advertiserid"),
    OFFER_LIMITS.advertiserId,
  );
  // Rakuten has no title: the description is the whole offer
  const title = clip(text(link, "offerdescription"), OFFER_LIMITS.title);

  if (!clickUrl)
    return { rejected: { externalId, reason: "no https clickurl" } };
  if (!externalId) return { rejected: { externalId, reason: "no offerid" } };
  if (!advertiserId) {
    return { rejected: { externalId, reason: "no advertiserid" } };
  }
  if (!title)
    return { rejected: { externalId, reason: "no offerdescription" } };

  const country = NETWORK_COUNTRIES[attr(child(link, "network"), "id") ?? ""];
  const raw = textFields(link);
  const promotionType = firstPromotionType(link);
  if (promotionType) raw.promotiontype = promotionType;

  return {
    offer: {
      network: "rakuten",
      externalId,
      advertiserId,
      advertiserName: text(link, "advertisername"),
      format: attr(link, "type") === "BANNER" ? "banner" : "text",
      promotionType,
      title,
      description: null,
      code: clip(text(link, "couponcode"), OFFER_LIMITS.code),
      clickUrl,
      landingUrl: null,
      startsAt: isoOrNull(text(link, "offerstartdate")),
      endsAt: isoOrNull(text(link, "offerenddate")),
      countries: country ? [country] : [],
      raw,
    },
  };
}

/** One page of the Rakuten Coupon API */
export function parseRakutenCoupons(xml: string): OfferPage {
  const feed = child(parseXml(xml), "couponfeed");
  const offers: NormalizedOffer[] = [];
  const rejected: RejectedRecord[] = [];

  for (const link of children(feed, "link")) {
    const result = readRakutenLink(link);
    if ("offer" in result) offers.push(result.offer);
    else rejected.push(result.rejected);
  }
  const totalPages = feed ? wholeNumber(text(feed, "TotalPages"), 1) : 1;
  return { offers, rejected, totalPages: Math.max(totalPages, 1) };
}

/** Link Locator getMerchByAppStatus/approved: every advertiser that approved us */
export function parseRakutenMerchants(xml: string): NetworkPartner[] {
  const answer = child(parseXml(xml), "getMerchByAppStatusResponse");
  const partners: NetworkPartner[] = [];

  for (const merchant of children(answer, "return")) {
    const advertiserId = text(merchant, "mid");
    const name = text(merchant, "name");
    if (!advertiserId || !name) continue;
    if (text(merchant, "applicationStatus") !== "Approved") continue;
    partners.push({ network: "rakuten", advertiserId, name, websiteUrl: null });
  }
  return partners;
}

/** The Rakuten network we import from: the US one */
export const RAKUTEN_US_NETWORK = 1;

/**
 * Partnerships v1 (JSON): the active partnerships in the US network. Others
 * (Famous Footwear Canada…) are left out: their offers are not for our visitors.
 */
export function parseRakutenPartnerships(json: unknown): {
  partners: NetworkPartner[];
  total: number;
} {
  if (!isNode(json)) return { partners: [], total: 0 };
  const list = Array.isArray(json.partnerships) ? json.partnerships : [];
  const partners: NetworkPartner[] = [];

  for (const entry of list) {
    if (!isNode(entry) || entry.status !== "active") continue;
    const advertiser = entry.advertiser;
    if (!isNode(advertiser)) continue;
    if (advertiser.network !== RAKUTEN_US_NETWORK) continue;
    const { id, name } = advertiser;
    const advertiserId =
      typeof id === "number" || typeof id === "string" ? String(id) : "";
    if (!advertiserId || typeof name !== "string" || !name.trim()) continue;
    partners.push({
      network: "rakuten",
      advertiserId,
      name: name.trim(),
      websiteUrl: null,
    });
  }

  const metadata = json._metadata;
  const total =
    isNode(metadata) && typeof metadata.total === "number"
      ? metadata.total
      : partners.length;
  return { partners, total };
}

/** The answer of POST /token: the access token and how long it lives */
export function readRakutenToken(json: unknown): {
  accessToken: string;
  expiresInMs: number;
} {
  if (!isNode(json) || typeof json.access_token !== "string") {
    throw new Error("Rakuten token answer has no access_token");
  }
  const seconds =
    typeof json.expires_in === "number" && json.expires_in > 0
      ? json.expires_in
      : 3600;
  return { accessToken: json.access_token, expiresInMs: seconds * 1000 };
}
