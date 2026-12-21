// lib/click-guard.ts

// Does a request to /api/go look like a person's click on our page?
// A person clicks a button on couponcreek.com; the browser then says where the
// request comes from: Sec-Fetch-Site "same-origin" (or "same-site" between www
// and the bare domain) and a Referer on our host. A robot that found the address
// and requests it directly has neither. Clicks that fail go to our store page,
// never to the network: a person loses one click, a network never sees a robot.

import { isBotUserAgent } from "@/lib/bot";

export interface ClickHeaders {
  userAgent: string | null;
  /** Sec-Fetch-Site: sent by every current browser on every request */
  fetchSite: string | null;
  referer: string | null;
}

export type ClickVerdict = "human" | "bot" | "not-from-page";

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
): ClickVerdict {
  if (isBotUserAgent(headers.userAgent)) return "bot";

  if (headers.fetchSite !== null) {
    return OUR_FETCH_SITES.has(headers.fetchSite) ? "human" : "not-from-page";
  }

  // An old browser without Sec-Fetch-Site: the Referer must be our own page
  const from = refererHost(headers.referer);
  return from !== null && bareHost(from) === bareHost(siteHost)
    ? "human"
    : "not-from-page";
}
