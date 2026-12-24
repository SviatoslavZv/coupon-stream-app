// lib/networks/cj-client.ts
//
// Requests to CJ: Advertiser Lookup (who we are joined with) and Link Search
// (their links). CJ allows about 25 calls a minute on these, so pages go one
// by one with a pause; a run of ~2300 links is ~25 pages, about a minute.

import { parseCjAdvertisers, parseCjLinks } from "@/lib/networks/cj";
import type {
  ClientDeps,
  NetworkClient,
  OfferBatch,
} from "@/lib/networks/client";
import { requestText } from "@/lib/networks/http";
import { collectPages } from "@/lib/networks/pages";
import type { RejectedRecord } from "@/lib/networks/types";

export interface CjConfig {
  token: string;
  companyId: string;
  websiteId: string;
}

/** CJ's largest page */
export const CJ_PAGE_SIZE = 100;
/** 2.5 s between pages → 24 calls a minute */
export const CJ_PAGE_DELAY_MS = 2_500;
export const CJ_MAX_PAGES = 40;

const ADVERTISER_LOOKUP_URL =
  "https://advertiser-lookup.api.cj.com/v2/advertiser-lookup";
const LINK_SEARCH_URL = "https://link-search.api.cj.com/v2/link-search";

export function createCjClient(
  config: CjConfig,
  deps: ClientDeps,
): NetworkClient {
  const init: RequestInit = {
    headers: { Authorization: `Bearer ${config.token}` },
  };
  const get = (url: string) =>
    requestText(url, init, { fetch: deps.fetch, sleep: deps.sleep });
  const pageOptions = {
    maxPages: CJ_MAX_PAGES,
    delayMs: CJ_PAGE_DELAY_MS,
    sleep: deps.sleep,
  };

  return {
    async fetchPartners() {
      const { items } = await collectPages(async (page) => {
        const url = new URL(ADVERTISER_LOOKUP_URL);
        url.search = new URLSearchParams({
          "requestor-cid": config.companyId,
          "advertiser-ids": "joined",
          "records-per-page": String(CJ_PAGE_SIZE),
          "page-number": String(page),
        }).toString();
        const { partners, totalPages } = parseCjAdvertisers(
          await get(url.toString()),
          CJ_PAGE_SIZE,
        );
        return { items: partners, totalPages };
      }, pageOptions);
      return items;
    },

    async fetchOffers(): Promise<OfferBatch> {
      const rejected: RejectedRecord[] = [];
      const collected = await collectPages(async (page) => {
        const url = new URL(LINK_SEARCH_URL);
        url.search = new URLSearchParams({
          "website-id": config.websiteId,
          "advertiser-ids": "joined",
          "records-per-page": String(CJ_PAGE_SIZE),
          "page-number": String(page),
        }).toString();
        const result = parseCjLinks(await get(url.toString()), CJ_PAGE_SIZE);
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
