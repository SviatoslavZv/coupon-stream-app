// lib/networks/rakuten-client.ts
//
// Requests to Rakuten: an access token first (POST /token, lives an hour),
// then Partnerships v1 (who approved us, JSON) and the Coupon API (offers,
// XML). The token is asked once per client and kept only in memory.

import type {
  ClientDeps,
  NetworkClient,
  OfferBatch,
} from "@/lib/networks/client";
import { requestText } from "@/lib/networks/http";
import { collectPages } from "@/lib/networks/pages";
import {
  RAKUTEN_US_NETWORK,
  parseRakutenCoupons,
  parseRakutenPartnerships,
  readRakutenToken,
} from "@/lib/networks/rakuten";
import type { RejectedRecord } from "@/lib/networks/types";

export interface RakutenConfig {
  clientId: string;
  clientSecret: string;
  /** Our publisher ID: the token's scope */
  sid: string;
}

const API = "https://api.linksynergy.com";
/** The Coupon API's largest page */
export const RAKUTEN_COUPON_PAGE_SIZE = 500;
export const RAKUTEN_PARTNER_PAGE_SIZE = 100;
/** A calm pace, well under Rakuten's per-minute limits */
export const RAKUTEN_PAGE_DELAY_MS = 1_500;
export const RAKUTEN_MAX_PAGES = 20;
/** Ask for a new token this long before the old one runs out */
const TOKEN_MARGIN_MS = 60_000;

export function createRakutenClient(
  config: RakutenConfig,
  deps: ClientDeps,
): NetworkClient {
  const options = { fetch: deps.fetch, sleep: deps.sleep };
  const pageOptions = {
    maxPages: RAKUTEN_MAX_PAGES,
    delayMs: RAKUTEN_PAGE_DELAY_MS,
    sleep: deps.sleep,
  };
  let token: { value: string; expiresAt: number } | null = null;

  async function accessToken(): Promise<string> {
    if (token && Date.now() < token.expiresAt - TOKEN_MARGIN_MS) {
      return token.value;
    }
    const key = Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString("base64");
    const body = await requestText(
      `${API}/token`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ scope: config.sid }).toString(),
      },
      // A wrong key will not get better on a second try
      { ...options, retries: 0 },
    );
    const { accessToken: value, expiresInMs } = readRakutenToken(
      JSON.parse(body),
    );
    token = { value, expiresAt: Date.now() + expiresInMs };
    return value;
  }

  async function get(url: string, accept: string): Promise<string> {
    const headers = {
      Authorization: `Bearer ${await accessToken()}`,
      Accept: accept,
    };
    return requestText(url, { headers }, options);
  }

  return {
    async fetchPartners() {
      const { items } = await collectPages(async (page) => {
        const url = new URL(`${API}/v1/partnerships`);
        url.search = new URLSearchParams({
          partner_status: "active",
          limit: String(RAKUTEN_PARTNER_PAGE_SIZE),
          page: String(page),
        }).toString();
        const json: unknown = JSON.parse(
          await get(url.toString(), "application/json"),
        );
        const { partners, total } = parseRakutenPartnerships(json);
        return {
          items: partners,
          totalPages: Math.max(1, Math.ceil(total / RAKUTEN_PARTNER_PAGE_SIZE)),
        };
      }, pageOptions);
      return items;
    },

    async fetchOffers(): Promise<OfferBatch> {
      const rejected: RejectedRecord[] = [];
      const collected = await collectPages(async (page) => {
        const url = new URL(`${API}/coupon/1.0`);
        url.search = new URLSearchParams({
          network: String(RAKUTEN_US_NETWORK),
          resultsperpage: String(RAKUTEN_COUPON_PAGE_SIZE),
          pagenumber: String(page),
        }).toString();
        const result = parseRakutenCoupons(
          await get(url.toString(), "application/xml"),
        );
        rejected.push(...result.rejected);
        return { items: result.offers, totalPages: result.totalPages };
      }, pageOptions);

      return {
        offers: collected.items,
        rejected,
        pagesRead: collected.pagesRead,
        truncated: collected.truncated,
      };
    },
  };
}
