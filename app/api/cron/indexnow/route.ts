import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cron";
import { buildSitemapEntries } from "@/lib/sitemap";
import { submitToIndexNow } from "@/lib/indexnow";
import { pickChangedUrls } from "@/lib/indexnow-payload";

/**
 * The cron runs once a day, and on Hobby it may start up to an hour late,
 * so we look a little further back than 24 hours. Sending a page twice is harmless.
 */
const LOOKBACK_HOURS = 26;

export async function GET(request: Request) {
  // Only Vercel Cron may call this route (protection from outside requests)
  if (!isAuthorizedCronRequest(request)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const since = new Date(Date.now() - LOOKBACK_HOURS * 60 * 60 * 1000);
  const entries = await buildSitemapEntries();
  const result = await submitToIndexNow(pickChangedUrls(entries, since));

  return NextResponse.json(result, {
    status: result.status === "failed" ? 502 : 200,
  });
}
