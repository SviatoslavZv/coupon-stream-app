// lib/day-change.ts
//
// What the nightly day change rebuilds, worked out from the pages that
// public.roll_day() reports (supabase/migrations/20261226120000_day_change.sql).
// Kept apart from the route so it can be tested without Next.js or a database.

import { brandPath, categoryPath, storePath } from "@/lib/site-paths";

/** One row of roll_day(): a page the day touched */
export interface TouchedPage {
  kind: string;
  key: string;
}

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

const PATH_OF: Record<string, (key: string) => string> = {
  store: storePath,
  category: categoryPath,
  brand: brandPath,
};

/** today is "YYYY-MM-DD" in UTC, the day roll_day() worked on */
export function planDayChange(
  touched: readonly TouchedPage[],
  today: string,
): DayChangePlan {
  const paths = new Set<string>();
  for (const { kind, key } of touched) {
    const toPath = PATH_OF[kind];
    if (toPath && key) paths.add(toPath(key));
  }

  return {
    paths: [...paths].sort(),
    summaries: paths.size > 0,
    everything: today.endsWith("-01"),
  };
}
