// app/api/cron/day-change/route.ts
//
// The nightly day change, right after midnight UTC (vercel.json). Public pages
// are cached for a week and rebuilt only when something on them changes; at
// midnight the calendar changes them. public.roll_day() deletes the coupons
// past their retention, and reports the stores, categories and brands where a
// coupon expired, started or was deleted since the last run. Only those pages
// are rebuilt (lib/day-change.ts), plus the summaries and the guides.
//
// The daily database call also keeps the Supabase project awake.

import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cron";
import { createAdminClient } from "@/lib/supabase/admin";
import { planDayChange } from "@/lib/day-change";
import {
  revalidateEverything,
  revalidateGuides,
  revalidatePages,
  revalidateSummaries,
} from "@/lib/revalidate";
import { todayUtc } from "@/lib/utils";

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await createAdminClient().rpc("roll_day");

  if (error) {
    console.error("Day change failed:", error.message);
    return NextResponse.json({ error: "Day change failed" }, { status: 500 });
  }

  const plan = planDayChange(data, todayUtc());

  if (plan.everything) {
    revalidateEverything();
  } else {
    revalidatePages(plan.paths);
    if (plan.summaries) revalidateSummaries();
    // Guides show coupons of many stores and product-link discounts that age
    revalidateGuides();
  }

  const report = {
    pages: plan.paths.length,
    summaries: plan.summaries,
    everything: plan.everything,
  };
  console.log("Day change finished:", report);
  return NextResponse.json(report);
}
