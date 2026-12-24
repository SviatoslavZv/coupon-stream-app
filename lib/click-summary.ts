// lib/click-summary.ts

// The dashboard's "Outbound clicks" tile, built from click_log_summary() rows
// (one row per verdict + kind + country with its count). Pure function.

import type { ClickVerdict } from "@/lib/click-guard";
import type { ClickTarget } from "@/lib/click-target";

export interface ClickSummaryRow {
  verdict: string;
  kind: string;
  country: string | null;
  clicks: number;
}

export interface CountryCount {
  /** Two letters, or null when the request had no country (localhost) */
  country: string | null;
  clicks: number;
}

export interface ClickSummary {
  total: number;
  byVerdict: Record<ClickVerdict, number>;
  /** Clicks that reached a network, by what was clicked */
  humanByKind: Record<ClickTarget["kind"], number>;
  /** Where the people come from, most first */
  humanCountries: CountryCount[];
  /** Where the requests kept from the network (every verdict but human) come from, most first */
  stoppedCountries: CountryCount[];
}

export const CLICK_SUMMARY_DAYS = 7;
export const CLICK_SUMMARY_TOP_COUNTRIES = 5;

const VERDICTS: readonly ClickVerdict[] = [
  "human",
  "bot",
  "not-from-page",
  "no-fetch-site",
];
const KINDS: readonly ClickTarget["kind"][] = ["coupon", "link", "banner"];

function isVerdict(value: string): value is ClickVerdict {
  return (VERDICTS as readonly string[]).includes(value);
}

function isKind(value: string): value is ClickTarget["kind"] {
  return (KINDS as readonly string[]).includes(value);
}

function topCountries(
  counts: Map<string | null, number>,
  limit: number,
): CountryCount[] {
  return [...counts.entries()]
    .map(([country, clicks]) => ({ country, clicks }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, limit);
}

export function summarizeClicks(
  rows: readonly ClickSummaryRow[],
  limit: number = CLICK_SUMMARY_TOP_COUNTRIES,
): ClickSummary {
  const byVerdict: Record<ClickVerdict, number> = {
    human: 0,
    bot: 0,
    "not-from-page": 0,
    "no-fetch-site": 0,
  };
  const humanByKind: Record<ClickTarget["kind"], number> = {
    coupon: 0,
    link: 0,
    banner: 0,
  };
  const human = new Map<string | null, number>();
  const stopped = new Map<string | null, number>();

  for (const row of rows) {
    if (!isVerdict(row.verdict)) continue;
    const clicks = Number(row.clicks);
    byVerdict[row.verdict] += clicks;

    const countries = row.verdict === "human" ? human : stopped;
    countries.set(row.country, (countries.get(row.country) ?? 0) + clicks);

    if (row.verdict === "human" && isKind(row.kind)) {
      humanByKind[row.kind] += clicks;
    }
  }

  return {
    total: VERDICTS.reduce((sum, verdict) => sum + byVerdict[verdict], 0),
    byVerdict,
    humanByKind,
    humanCountries: topCountries(human, limit),
    stoppedCountries: topCountries(stopped, limit),
  };
}
