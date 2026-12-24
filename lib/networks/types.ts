// lib/networks/types.ts
//
// The one shape every network is read into (stage C3). The CJ and Rakuten
// parsers turn their own XML into these; the rules of stage C4 only ever see
// these, never a network's raw answer.

/** The networks in the database check (store_networks.network, network_offers.network) */
export const NETWORKS = ["cj", "rakuten", "impact"] as const;
export type Network = (typeof NETWORKS)[number];

/** How the offer is shown by the network: a banner is never a coupon by itself */
export type OfferFormat = "text" | "banner";

/** One offer from a feed, cleaned: one row of network_offers */
export interface NormalizedOffer {
  network: Network;
  /** CJ link-id, Rakuten offerid ("2119648.3"): unique within the network */
  externalId: string;
  advertiserId: string;
  /** As the network names the advertiser (one CJ advertiser can cover several shops) */
  advertiserName: string | null;
  format: OfferFormat;
  /** The network's own word for the offer: CJ "Coupon", Rakuten "Percentage off"… */
  promotionType: string | null;
  title: string;
  description: string | null;
  code: string | null;
  /** The affiliate link: https only */
  clickUrl: string;
  /** The store page the link leads to, when the network says (CJ destination) */
  landingUrl: string | null;
  /** ISO 8601 in UTC */
  startsAt: string | null;
  endsAt: string | null;
  /** Two-letter country codes; empty when the network did not say */
  countries: string[];
  /** The record's source fields as sent (minus HTML snippets), for checking a decision later */
  raw: Record<string, string>;
}

/** An advertiser that has us as a partner: one row of store_networks once linked */
export interface NetworkPartner {
  network: Network;
  advertiserId: string;
  name: string;
  /** The advertiser's site as the network has it, to match it to our store */
  websiteUrl: string | null;
}

/** A record that could not become an offer, and why: logged, never published */
export interface RejectedRecord {
  externalId: string | null;
  reason: string;
}

/** One page of a network's offers, read */
export interface OfferPage {
  offers: NormalizedOffer[];
  rejected: RejectedRecord[];
  /** Pages the network says it has (1 when it says nothing) */
  totalPages: number;
}
