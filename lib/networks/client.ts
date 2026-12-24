// lib/networks/client.ts
//
// What every network client takes and gives back, so the import (C4) can run
// CJ, Rakuten and later Impact the same way.

import type { Fetch } from "@/lib/networks/http";
import type {
  NetworkPartner,
  NormalizedOffer,
  RejectedRecord,
} from "@/lib/networks/types";

/** Passed in from outside: the real fetch and timer in the cron, fakes in tests */
export interface ClientDeps {
  fetch: Fetch;
  sleep: (ms: number) => Promise<void>;
}

/** Everything one network gave in one run */
export interface OfferBatch {
  offers: NormalizedOffer[];
  rejected: RejectedRecord[];
  pagesRead: number;
  /** More pages than the cap: the rest comes in the next run */
  truncated: boolean;
}

export interface NetworkClient {
  /** Advertisers that have us as a partner right now */
  fetchPartners(): Promise<NetworkPartner[]>;
  /** Every current offer of those advertisers */
  fetchOffers(): Promise<OfferBatch>;
}
