// lib/amazon-recheck.ts

import "server-only";
import { AMAZON_STORE_SLUG } from "@/lib/constants/amazon";
import type { ShopLinkCheckStatus } from "@/lib/constants/shop-links";
import {
  decideCheck,
  outcomesForBatch,
  type CheckOutcome,
} from "@/lib/amazon-check";
import { MAX_PAGE_SIZE, searchAmazonProducts } from "@/lib/partnerboost";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeFailure } from "@/lib/write-check";

interface LinkToCheck {
  id: string;
  asin: string;
}

/** Links left as they were, and why: the PartnerBoost answer could not be trusted for them */
type Unchanged = "unreadable" | "unconfirmed";

export type RecheckReport = Record<
  ShopLinkCheckStatus | Unchanged | "failed",
  number
> & {
  total: number;
};

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function runAmazonRecheck(): Promise<RecheckReport> {
  const supabase = createAdminClient();

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("slug", AMAZON_STORE_SLUG)
    .maybeSingle();
  if (storeError) {
    throw new Error(`Failed to load Amazon store: ${storeError.message}`);
  }
  if (!store) {
    throw new Error(`Store "${AMAZON_STORE_SLUG}" not found`);
  }

  const { data, error } = await supabase
    .from("shop_links")
    .select("id, asin")
    .eq("store_id", store.id)
    .eq("kind", "product")
    .eq("is_active", true)
    .not("asin", "is", null);
  if (error) {
    throw new Error(`Failed to load Amazon links: ${error.message}`);
  }

  // The query already skips links without an ASIN, but the type cannot know that: keep only rows that have one
  const links: LinkToCheck[] = data.flatMap(({ id, asin }) =>
    asin ? [{ id, asin }] : [],
  );
  const report: RecheckReport = {
    total: links.length,
    ok: 0,
    out_of_stock: 0,
    no_commission: 0,
    not_found: 0,
    unreadable: 0,
    unconfirmed: 0,
    failed: 0,
  };

  for (const batch of chunk(links, MAX_PAGE_SIZE)) {
    const asins = batch.map((link) => link.asin);
    let outcomes: Map<string, CheckOutcome>;
    try {
      const page = await searchAmazonProducts({
        asins,
        limit: batch.length,
      });
      if (page.unreadable.length > 0) {
        // Never silent: which products PartnerBoost sent in a form we could not read, and why
        console.warn(
          `PartnerBoost sent ${page.unreadable.length} product(s) we could not read:`,
          page.unreadable,
        );
      }
      outcomes = outcomesForBatch(asins, page.products, page.unreadable);
    } catch (err) {
      console.error("PartnerBoost recheck request failed:", err);
      report.failed += batch.length;
      continue;
    }

    const checkedAt = new Date().toISOString();
    for (const link of batch) {
      const outcome = outcomes.get(link.asin);
      const update = outcome ? decideCheck(outcome, checkedAt) : null;

      // In doubt: the link keeps its status and its last check date
      if (!update) {
        if (outcome?.kind === "unconfirmed") report.unconfirmed++;
        else report.unreadable++;
        continue;
      }

      const failure = writeFailure(
        await supabase
          .from("shop_links")
          .update(update)
          .eq("id", link.id)
          .select("id"),
      );

      if (failure) {
        console.error(`Failed to update link ${link.id}:`, failure);
        report.failed++;
      } else {
        report[update.check_status]++;
      }
    }
  }

  if (report.unconfirmed > 0) {
    console.warn(
      `${report.unconfirmed} link(s) were missing from a PartnerBoost answer too broken to trust; their status is unchanged`,
    );
  }

  return report;
}
