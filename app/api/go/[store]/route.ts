// app/api/go/[store]/route.ts

// Every way off the site: coupons, guide products, store banners. The affiliate
// address is looked up here and given only to a click that looks like a person on
// our page (lib/click-guard.ts). A click without Sec-Fetch-Site goes to the
// store's own site with no affiliate link; robots and direct hits go to our store
// page. So the networks only see real visitors.

import { after, NextResponse, type NextRequest } from "next/server";
import {
  getStoreRedirectUrl,
  getStoreWebsiteUrl,
  recordClick,
} from "@/lib/redirect";
import { readClickTarget } from "@/lib/click-target";
import { judgeClick, markOwnClick } from "@/lib/click-guard";
import { hasAdminSessionCookie } from "@/lib/admin-session";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/server-env";
import { subnetworkUrl } from "@/lib/subnetwork";
import { buildClickLogRow } from "@/lib/click-log-row";
import { writeClickLog } from "@/lib/click-log";
import {
  markRepeatClick,
  REPEAT_COOKIE_PATH,
  REPEAT_WINDOW_SECONDS,
  repeatCookieName,
} from "@/lib/click-repeat";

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

  const clickHeaders = {
    userAgent: request.headers.get("user-agent"),
    fetchSite: request.headers.get("sec-fetch-site"),
    referer: request.headers.get("referer"),
  };
  const target = readClickTarget(request.nextUrl.searchParams);
  const repeatCookie = repeatCookieName(slug, target);
  // Our own clicks (signed in to the admin) and a second press on the same
  // thing within minutes are logged apart from the visitors
  const verdict = markRepeatClick(
    markOwnClick(
      judgeClick(clickHeaders, request.nextUrl.host),
      hasAdminSessionCookie(
        request.cookies.getAll().map((cookie) => cookie.name),
        getPublicEnv().NEXT_PUBLIC_SUPABASE_URL,
      ),
    ),
    request.cookies.has(repeatCookie),
  );

  // Every request is logged, robots included: the log is how we see what the
  // check stops (lib/click-log.ts). Written after the response, never awaited.
  const logRow = buildClickLogRow({
    storeSlug: slug,
    target,
    verdict,
    ...clickHeaders,
    country: request.headers.get("x-vercel-ip-country"),
  });
  after(() => writeClickLog(logRow));

  const ourStorePage = new URL(
    `/store/${encodeURIComponent(slug)}`,
    request.url,
  );

  // Maybe an old browser, maybe a robot with a copied Referer: the store itself,
  // never the network. One small query; our store page if the store has no site.
  if (verdict === "no-fetch-site") {
    return redirectWithoutCache(
      (await getStoreWebsiteUrl(slug)) ?? ourStorePage,
    );
  }

  // Not a person clicking on our page: our store page, no network, no count.
  // No store lookup for these: only the small log write after the response.
  if (verdict !== "human" && verdict !== "admin" && verdict !== "repeat") {
    return redirectWithoutCache(ourStorePage);
  }

  const redirectInfo = await getStoreRedirectUrl(slug, target);

  if (!redirectInfo) {
    return redirectWithoutCache(new URL("/", request.url));
  }

  // Counted after the visitor is on the way: the redirect does not wait for the database
  // Our own clicks and repeats go to the store too, but never add to a coupon's use count
  const { couponId } = redirectInfo;
  if (couponId && verdict === "human") {
    after(() => recordClick(couponId));
  }

  // No program with this store: a sub-network may still earn on the click
  const env = getServerEnv();
  const destination =
    (redirectInfo.isStoreSite &&
      subnetworkUrl(redirectInfo.url, slug, {
        sovrnKey: env.SOVRN_API_KEY,
        skimlinksId: env.SKIMLINKS_PUBLISHER_ID,
      })) ||
    redirectInfo.url;

  const response = redirectWithoutCache(destination);
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  // A counted click is remembered for a few minutes, from the first press on
  if (verdict === "human") {
    response.cookies.set(repeatCookie, "1", {
      path: REPEAT_COOKIE_PATH,
      maxAge: REPEAT_WINDOW_SECONDS,
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      sameSite: "lax",
    });
  }
  return response;
}
