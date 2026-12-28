// lib/click-guard.ts

// Does a request to /api/go look like a person's click on our page?
// A person clicks a button on couponcreek.com; the browser then says where the
// request comes from with Sec-Fetch-Site: "same-origin" (or "same-site" between
// www and the bare domain). Every current browser sends it (Safari since 16.4).
// Only such a click goes to the affiliate network.
//
// The click log of 21–23.12 showed why the Referer alone is not enough: 232 of
// 235 "human" clicks had no Sec-Fetch-Site and a Referer copied from our domain,
// all desktop, from many countries — robots. So:
//   human          Sec-Fetch-Site is ours            → the network (affiliate link)
//   no-fetch-site  no Sec-Fetch-Site, Referer is ours → the store's own site, no
//                  affiliate link: an old browser still reaches the store, a robot
//                  never reaches the network
//   not-from-page  anything else                     → our store page
//   bot            a known robot User-Agent          → our store page
//   admin          a "human" click from a browser signed in to the admin: our
//                  own check, it goes to the network like any click but is not
//                  counted as a visitor (markOwnClick)
//   repeat         a "human" click on the same coupon, link or banner within a
//                  few minutes: it goes to the network, but is counted once
//                  (lib/click-repeat.ts)

import { isBotUserAgent } from "@/lib/bot";

export interface ClickHeaders {
  userAgent: string | null;
  /** Sec-Fetch-Site: sent by every current browser on every request */
  fetchSite: string | null;
  referer: string | null;
}

export type ClickVerdict =
  "human" | "bot" | "not-from-page" | "no-fetch-site" | "admin" | "repeat";

/** The verdicts of visitors and robots: what the click tile counts (not our own, not repeats) */
export type CountedVerdict = Exclude<ClickVerdict, "admin" | "repeat">;

const OUR_FETCH_SITES = new Set(["same-origin", "same-site"]);

/** The host without "www.", so www.couponcreek.com and couponcreek.com are one site */
function bareHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}

function refererHost(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).host;
  } catch {
    return null;
  }
}

export function judgeClick(
  headers: ClickHeaders,
  siteHost: string,
): CountedVerdict {
  if (isBotUserAgent(headers.userAgent)) return "bot";

  if (headers.fetchSite !== null) {
    return OUR_FETCH_SITES.has(headers.fetchSite) ? "human" : "not-from-page";
  }

  // No Sec-Fetch-Site: an old browser or a robot with a copied Referer.
  // Either way not the network; from our page it may still go to the store itself.
  const from = refererHost(headers.referer);
  return from !== null && bareHost(from) === bareHost(siteHost)
    ? "no-fetch-site"
    : "not-from-page";
}

/**
 * A person's click from a browser signed in to our admin is our own check
 * (C0.8 left ~27 of them in the log on 24.12): it still goes to the store
 * through the network, but the log keeps it apart from the visitors.
 */
export function markOwnClick(
  verdict: CountedVerdict,
  signedIn: boolean,
): ClickVerdict {
  return signedIn && verdict === "human" ? "admin" : verdict;
}
