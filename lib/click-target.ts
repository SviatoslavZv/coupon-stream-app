// lib/click-target.ts

// What an outbound click is for. Every way off the site goes through our server,
// /api/go/<store>?…, so the affiliate address never appears in a page: not in an
// <a href>, not in the data React sends to the browser. Only the server knows it,
// and gives it only to a click that looks human (lib/click-guard.ts).

import { z } from "zod";

const IdSchema = z.uuid();
/** The same shape as guide slugs: a cut or altered value is simply ignored */
const GuideSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(100);

export type ClickTarget =
  /** A coupon's "Get Deal" / "Show Code": the coupon's own link, else the store's */
  | { kind: "coupon"; couponId: string | null }
  /** A product of a guide: the shop link, labelled with the guide for network reports */
  | { kind: "link"; linkId: string; guideSlug: string | null }
  /** The store's banner */
  | { kind: "banner" };

const CLICK_PARAMS = {
  coupon: "coupon",
  link: "link",
  guide: "guide",
  banner: "banner",
} as const;

/** Reads the query of /api/go/<store>. Anything unclear falls back to the store's own link. */
export function readClickTarget(params: URLSearchParams): ClickTarget {
  const linkId = IdSchema.safeParse(params.get(CLICK_PARAMS.link));
  if (linkId.success) {
    const guide = GuideSlugSchema.safeParse(params.get(CLICK_PARAMS.guide));
    return {
      kind: "link",
      linkId: linkId.data,
      guideSlug: guide.success ? guide.data : null,
    };
  }

  if (params.has(CLICK_PARAMS.banner)) {
    return { kind: "banner" };
  }

  const couponId = IdSchema.safeParse(params.get(CLICK_PARAMS.coupon));
  return { kind: "coupon", couponId: couponId.success ? couponId.data : null };
}

function goPath(storeSlug: string, query: Record<string, string>): string {
  const search = new URLSearchParams(query).toString();
  return `/api/go/${encodeURIComponent(storeSlug)}?${search}`;
}

export function couponClickPath(storeSlug: string, couponId: string): string {
  return goPath(storeSlug, { [CLICK_PARAMS.coupon]: couponId });
}

export function linkClickPath(
  storeSlug: string,
  linkId: string,
  guideSlug: string,
): string {
  return goPath(storeSlug, {
    [CLICK_PARAMS.link]: linkId,
    [CLICK_PARAMS.guide]: guideSlug,
  });
}

export function bannerClickPath(storeSlug: string): string {
  return goPath(storeSlug, { [CLICK_PARAMS.banner]: "1" });
}
