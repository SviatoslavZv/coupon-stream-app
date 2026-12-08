// lib/actions/indexnow.ts

"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { buildSitemapEntries } from "@/lib/sitemap";
import { submitToIndexNow } from "@/lib/indexnow";
import { ADMIN_ROUTES, withNotice } from "@/lib/constants/admin";

/**
 * Sends every page of the sitemap to IndexNow at once. Meant for the first run
 * and for rare cases like a big cleanup; day to day the nightly cron sends only changed pages.
 */
export async function submitAllPagesToIndexNow(): Promise<void> {
  await requireAdmin();

  const entries = await buildSitemapEntries();
  const result = await submitToIndexNow(entries.map((entry) => entry.url));

  redirect(
    withNotice(
      ADMIN_ROUTES.dashboard,
      result.status === "sent" ? "indexnowSent" : "indexnowFailed",
    ),
  );
}
