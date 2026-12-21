// lib/click-log-row.ts

// Turns one /api/go request into a click_log row (supabase/migrations/20261221120000_click_log.sql).
// Pure: no database, so the rules are tested in lib/click-log-row.test.ts.
// Only what the bot decision needs is kept: no IP, no User-Agent.

import type { ClickTarget } from "@/lib/click-target";
import type { ClickVerdict } from "@/lib/click-guard";
import type { TablesInsert } from "@/types/supabase";

export type ClickLogRow = TablesInsert<"click_log">;

export interface ClickLogInput {
  storeSlug: string;
  target: ClickTarget;
  verdict: ClickVerdict;
  userAgent: string | null;
  fetchSite: string | null;
  referer: string | null;
  /** Vercel's x-vercel-ip-country header */
  country: string | null;
}

/** The same limits as the table's checks, so a strange request never fails the insert */
const SLUG_MAX = 100;
const FETCH_SITE_MAX = 20;
const COUNTRY_PATTERN = /^[A-Z]{2}$/;
/** Phones and tablets; everything else, robots included, counts as desktop */
const MOBILE_PATTERN = /Mobi|Android|iPhone|iPad|iPod/i;

export function buildClickLogRow(input: ClickLogInput): ClickLogRow {
  const country = input.country?.trim().toUpperCase() ?? "";

  return {
    store_slug: input.storeSlug.slice(0, SLUG_MAX) || "-",
    kind: input.target.kind,
    verdict: input.verdict,
    country: COUNTRY_PATTERN.test(country) ? country : null,
    device: MOBILE_PATTERN.test(input.userAgent ?? "") ? "mobile" : "desktop",
    fetch_site: input.fetchSite?.slice(0, FETCH_SITE_MAX) ?? null,
    has_referer: Boolean(input.referer?.trim()),
  };
}
