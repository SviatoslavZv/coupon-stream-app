// app/api/go/[store]/route.ts

// Every way off the site: coupons, guide products, store banners. The affiliate
// address is looked up here and given only to a click that looks like a person on
// our page (lib/click-guard.ts). Robots and direct hits go to our store page
// instead, so the networks only see real visitors.

import { after, NextResponse, type NextRequest } from "next/server";
import { getStoreRedirectUrl, recordClick } from "@/lib/redirect";
import { readClickTarget } from "@/lib/click-target";
import { judgeClick } from "@/lib/click-guard";

const NO_CACHE =
  "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0";

function redirectWithoutCache(url: URL | string, status = 307): NextResponse {
  const response = NextResponse.redirect(url, { status });
  response.headers.set("Cache-Control", NO_CACHE);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/go/[store]">,
) {
  const { store: slug } = await params;

  const verdict = judgeClick(
    {
      userAgent: request.headers.get("user-agent"),
      fetchSite: request.headers.get("sec-fetch-site"),
      referer: request.headers.get("referer"),
    },
    request.nextUrl.host,
  );

  // Not a person clicking on our page: our store page, no network, no count.
  // Checked before the database, so these requests cost almost nothing.
  if (verdict !== "human") {
    return redirectWithoutCache(
      new URL(`/store/${encodeURIComponent(slug)}`, request.url),
    );
  }

  const redirectInfo = await getStoreRedirectUrl(
    slug,
    readClickTarget(request.nextUrl.searchParams),
  );

  if (!redirectInfo) {
    return redirectWithoutCache(new URL("/", request.url));
  }

  // Counted after the visitor is on the way: the redirect does not wait for the database
  const { couponId } = redirectInfo;
  if (couponId) {
    after(() => recordClick(couponId));
  }

  const response = redirectWithoutCache(redirectInfo.url);
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}
