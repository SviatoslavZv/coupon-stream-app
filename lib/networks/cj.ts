// lib/networks/cj.ts
//
// CJ answers (XML) → our shapes. Link Search gives offers, Advertiser Lookup
// gives the advertisers we are joined with. Only reads text: the requests
// themselves live in the CJ client.

import {
  attr,
  child,
  children,
  parseXml,
  text,
  textFields,
  wholeNumber,
  type XmlNode,
} from "@/lib/networks/xml";
import {
  OFFER_LIMITS,
  clip,
  cjDate,
  countryList,
  httpsOrNull,
} from "@/lib/networks/normalize";
import type {
  NetworkPartner,
  NormalizedOffer,
  OfferPage,
  RejectedRecord,
} from "@/lib/networks/types";

/** HTML snippets: large, and the same as clickUrl + the text we keep */
const CJ_SKIP_RAW = new Set([
  "link-code-html",
  "link-code-javascript",
  "ad-content",
]);

/** Pages of a CJ list: total-matched / records-returned, rounded up */
function cjTotalPages(list: XmlNode | null, pageSize: number): number {
  const total = wholeNumber(attr(list, "total-matched"), 0);
  return Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
}

function readCjLink(
  link: XmlNode,
): { offer: NormalizedOffer } | { rejected: RejectedRecord } {
  const externalId = clip(text(link, "link-id"), OFFER_LIMITS.externalId);
  const advertiserId = clip(
    text(link, "advertiser-id"),
    OFFER_LIMITS.advertiserId,
  );
  const title = clip(text(link, "link-name"), OFFER_LIMITS.title);
  const clickUrl = httpsOrNull(text(link, "clickUrl"));

  if (!externalId || !advertiserId) {
    return { rejected: { externalId, reason: "no link-id or advertiser-id" } };
  }
  if (!title) return { rejected: { externalId, reason: "no link-name" } };
  if (!clickUrl)
    return { rejected: { externalId, reason: "no https clickUrl" } };

  return {
    offer: {
      network: "cj",
      externalId,
      advertiserId,
      advertiserName: text(link, "advertiser-name"),
      format: text(link, "link-type") === "Banner" ? "banner" : "text",
      promotionType: text(link, "promotion-type"),
      title,
      description: clip(text(link, "description"), OFFER_LIMITS.description),
      code: clip(text(link, "coupon-code"), OFFER_LIMITS.code),
      clickUrl,
      landingUrl: httpsOrNull(text(link, "destination")),
      startsAt: cjDate(text(link, "promotion-start-date")),
      endsAt: cjDate(text(link, "promotion-end-date")),
      countries: countryList(text(link, "targeted-countries")),
      raw: textFields(link, CJ_SKIP_RAW),
    },
  };
}

/** One page of CJ Link Search (pageSize = the records-per-page we asked for) */
export function parseCjLinks(xml: string, pageSize: number): OfferPage {
  const list = child(child(parseXml(xml), "cj-api") ?? {}, "links");
  const offers: NormalizedOffer[] = [];
  const rejected: RejectedRecord[] = [];

  for (const link of children(list, "link")) {
    const result = readCjLink(link);
    if ("offer" in result) offers.push(result.offer);
    else rejected.push(result.rejected);
  }
  return { offers, rejected, totalPages: cjTotalPages(list, pageSize) };
}

/** One page of CJ Advertiser Lookup: the advertisers whose status is "joined" */
export function parseCjAdvertisers(
  xml: string,
  pageSize: number,
): { partners: NetworkPartner[]; totalPages: number } {
  const list = child(child(parseXml(xml), "cj-api") ?? {}, "advertisers");
  const partners: NetworkPartner[] = [];

  for (const advertiser of children(list, "advertiser")) {
    const advertiserId = text(advertiser, "advertiser-id");
    const name = text(advertiser, "advertiser-name");
    if (!advertiserId || !name) continue;
    if (text(advertiser, "relationship-status") !== "joined") continue;
    partners.push({
      network: "cj",
      advertiserId,
      name,
      websiteUrl: text(advertiser, "program-url"),
    });
  }
  return { partners, totalPages: cjTotalPages(list, pageSize) };
}
