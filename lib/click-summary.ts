// lib/click-summary.ts

// The dashboard's "Outbound clicks" tile, built from click_log_summary() rows
// (one row per verdict + kind + country with its count). Pure function.

import type { CountedVerdict } from "@/lib/click-guard";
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
  /** Visitors and robots; our own clicks are not in it */
  total: number;
  byVerdict: Record<CountedVerdict, number>;
  /** Clicks from a browser signed in to the admin: our own checks */
  ownClicks: number;
  /** A person's second click on the same thing within minutes (lib/click-repeat.ts) */
  repeatClicks: number;
  /** Clicks that reached a network, by what was clicked */
  humanByKind: Record<ClickTarget["kind"], number>;
  /** Where the people come from, most first */
  humanCountries: CountryCount[];
  /** Where the requests kept from the network (every verdict but human) come from, most first */
  stoppedCountries: CountryCount[];
}

export const CLICK_SUMMARY_DAYS = 7;
export const CLICK_SUMMARY_TOP_COUNTRIES = 5;

const VERDICTS: readonly CountedVerdict[] = [
  "human",
  "bot",
  "not-from-page",
  "no-fetch-site",
];
const KINDS: readonly ClickTarget["kind"][] = ["coupon", "link", "banner"];

function isVerdict(value: string): value is CountedVerdict {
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
  const byVerdict: Record<CountedVerdict, number> = {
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
  let ownClicks = 0;
  let repeatClicks = 0;

  for (const row of rows) {
    if (row.verdict === "admin") {
      ownClicks += Number(row.clicks);
      continue;
    }
    if (row.verdict === "repeat") {
      repeatClicks += Number(row.clicks);
      continue;
    }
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
    ownClicks,
    repeatClicks,
    humanByKind,
    humanCountries: topCountries(human, limit),
    stoppedCountries: topCountries(stopped, limit),
  };
}
