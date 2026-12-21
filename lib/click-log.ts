// lib/click-log.ts

// Writes a click_log row. Called from /api/go inside after(): the visitor already
// has the redirect, so a slow or failed write never delays or breaks a click.
// The secret key (service_role) is the only role allowed to insert.

import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ClickLogRow } from "@/lib/click-log-row";

export async function writeClickLog(row: ClickLogRow): Promise<void> {
  try {
    const { error } = await createAdminClient().from("click_log").insert(row);
    if (error) {
      console.error(`Failed to write click log: ${error.message}`);
    }
  } catch (error) {
    // e.g. SUPABASE_SECRET_KEY missing locally: the click itself is unaffected
    console.error("Click log unavailable:", error);
  }
}
