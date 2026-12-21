// lib/admin-clicks.ts

// The admin's view of click_log: counts for the dashboard tile.
// Grouping happens in the database (click_log_summary), RLS lets only the admin read.

import "server-only";
import { requireAdmin } from "@/lib/auth";
import {
  CLICK_SUMMARY_DAYS,
  summarizeClicks,
  type ClickSummary,
} from "@/lib/click-summary";

export async function getClickSummaryForAdmin(
  days: number = CLICK_SUMMARY_DAYS,
): Promise<ClickSummary> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase.rpc("click_log_summary", {
    p_days: days,
  });

  if (error) {
    throw new Error(`Failed to fetch click summary: ${error.message}`);
  }

  return summarizeClicks(data);
}
