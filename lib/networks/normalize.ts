// lib/networks/normalize.ts
//
// Rules shared by every network's parser: dates, countries, links, text
// lengths, and the hash that tells the import an offer has not changed.

import { createHash } from "node:crypto";

import { isHttpsUrl } from "@/lib/utils";
import type { NormalizedOffer } from "@/lib/networks/types";

/** The same limits as the network_offers checks in the database */
export const OFFER_LIMITS = {
  title: 500,
  description: 2000,
  code: 100,
  externalId: 100,
  advertiserId: 50,
} as const;

/** Cuts text to the database limit; empty stays null */
export function clip(value: string | null, max: number): string | null {
  if (value === null) return null;
  const collapsed = value.replace(/\s+/g, " ").trim();
  if (!collapsed) return null;
  return collapsed.length <= max
    ? collapsed
    : `${collapsed.slice(0, max - 1).trimEnd()}…`;
}

/** An https address, or null: http and broken addresses never reach the site */
export function httpsOrNull(value: string | null): string | null {
  return value !== null && isHttpsUrl(value) ? value : null;
}

const CJ_DATE = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})(?:\.\d+)?$/;

/**
 * CJ dates come without a zone: "2026-12-30 16:00:00.0". They are UTC: the
 * offers saved on 22.12 end at 15:59 and 16:00, midnight in the advertiser's
 * UTC+8, and their text says "valid until 2026/12/31".
 */
export function cjDate(value: string | null): string | null {
  const match = value?.match(CJ_DATE);
  return match ? isoOrNull(`${match[1]}T${match[2]}Z`) : null;
}

/** Any ISO date ("2026-04-15T17:51Z") to full ISO in UTC, or null */
export function isoOrNull(value: string | null): string | null {
  if (value === null) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/** "GB, US" → ["GB", "US"]; anything that is not two letters is dropped */
export function countryList(value: string | null): string[] {
  if (value === null) return [];
  const codes = value
    .split(/[\s,;]+/)
    .map((code) => code.trim().toUpperCase())
    .filter((code) => /^[A-Z]{2}$/.test(code));
  return [...new Set(codes)].sort();
}

/**
 * sha256 of everything the rules look at (raw left out: the networks change
 * EPC and other numbers there every day). Same hash → nothing to redo.
 */
export function offerHash(offer: NormalizedOffer): string {
  const fields: Omit<NormalizedOffer, "raw"> & { raw?: unknown } = {
    ...offer,
  };
  delete fields.raw;
  return createHash("sha256").update(JSON.stringify(fields)).digest("hex");
}
