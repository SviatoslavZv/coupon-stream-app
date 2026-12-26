// lib/day-change.ts
//
// What the nightly day change rebuilds, worked out from the pages that
// public.roll_day() reports (supabase/migrations/20261226120000_day_change.sql).
// Kept apart from the route so it can be tested without Next.js or a database.

import { touchedPaths, type TouchedPage } from "@/lib/site-paths";

export interface DayChangePlan {
  /** Store, category and brand pages to rebuild */
  paths: string[];
  /** Offer counts changed: home, /stores, /categories, /brands, sitemap, search index */
  summaries: boolean;
  /**
   * A new month: every page title carries the month ("Dec 2026") and the
   * footer the year, so the whole site is rebuilt once
   */
  everything: boolean;
}

/** today is "YYYY-MM-DD" in UTC, the day roll_day() worked on */
export function planDayChange(
  touched: readonly TouchedPage[],
  today: string,
): DayChangePlan {
  const paths = touchedPaths(touched);
  return {
    paths,
    summaries: paths.length > 0,
    everything: today.endsWith("-01"),
  };
}
