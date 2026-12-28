// lib/redirect.ts

import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicClient } from "@/lib/supabase/public";
import { firstHttpsUrl, isHttpsUrl } from "@/lib/utils";
import { guideTrackingId, withTrackingId } from "@/lib/network-links";
import type { ClickTarget } from "@/lib/click-target";

export interface RedirectTarget {
  url: string;
  /** The coupon the click counts for: null when the address named none or a wrong one */
  couponId: string | null;
  /**
   * The store's own site, with no affiliate link anywhere (no program with the
   * store): the one case a sub-network may earn on (lib/subnetwork.ts)
   */
  isStoreSite: boolean;
}

/**
 * Where an outbound click goes. Each target falls back to the store's affiliate
 * link, then the store's site; a link that is not a whole https address is skipped,
 * so a broken field never sends a visitor nowhere. Only records of this very store
 * are used: /api/go/a?coupon=<a coupon of store b> does not reach store b.
 */
export async function getStoreRedirectUrl(
  slug: string,
  target: ClickTarget,
): Promise<RedirectTarget | null> {
  const supabase = getPublicClient();

  const { data: store, error } = await supabase
    .from("stores")
    .select("id, affiliate_link, website_url, banner_link")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch redirect info: ${error.message}`);
  }

  if (!store) {
    return null;
  }

  let couponId: string | null = null;
  let ownLink: string | null = null;

  if (target.kind === "banner") {
    ownLink = store.banner_link;
  } else if (target.kind === "link") {
    const { data: link, error: linkError } = await supabase
      .from("shop_links")
      .select("url")
      .eq("id", target.linkId)
      .eq("store_id", store.id)
      .maybeSingle();

    if (linkError) {
      console.error(`Failed to fetch shop link: ${linkError.message}`);
    } else if (link) {
      // The guide label in network reports, as the guide page used to add it
      ownLink = target.guideSlug
        ? withTrackingId(link.url, guideTrackingId(target.guideSlug))
        : link.url;
    }
  } else if (target.couponId) {
    const { data: coupon, error: couponError } = await supabase
      .from("coupons")
      .select("id, affiliate_link")
      .eq("id", target.couponId)
      .eq("store_id", store.id)
      .maybeSingle();

    if (couponError) {
      console.error(`Failed to fetch coupon link: ${couponError.message}`);
    } else if (coupon) {
      couponId = coupon.id;
      ownLink = coupon.affiliate_link;
    }
  }

  if (ownLink && !isHttpsUrl(ownLink)) {
    console.error(
      `Store ${slug}: a broken ${target.kind} link, using the store link`,
    );
  }

  const url = firstHttpsUrl([ownLink, store.affiliate_link, store.website_url]);
  if (!url) return null;

  const isStoreSite =
    url === store.website_url &&
    !isHttpsUrl(ownLink) &&
    !isHttpsUrl(store.affiliate_link);
  return { url, couponId, isStoreSite };
}

/**
 * The store's own site, without an affiliate link: where a click that may be a
 * person but is not trusted enough for the network goes (verdict "no-fetch-site").
 * Null when the store has no usable site or does not exist.
 */
export async function getStoreWebsiteUrl(slug: string): Promise<string | null> {
  const { data, error } = await getPublicClient()
    .from("stores")
    .select("website_url")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();

  if (error) {
    console.error(`Failed to fetch store site: ${error.message}`);
    return null;
  }
  return firstHttpsUrl([data?.website_url]);
}

/**
 * Adds one to the coupon's click count. Runs in after(), with the secret key:
 * the counting function is closed to visitors (20261224200000), so nobody can
 * call it straight through the public API and inflate the numbers.
 */
export async function recordClick(couponId: string): Promise<void> {
  try {
    const { error } = await createAdminClient().rpc("increment_coupon_click", {
      coupon_id_input: couponId,
    });
    if (error) {
      console.error(`Failed to record click: ${error.message}`);
    }
  } catch (error) {
    // e.g. SUPABASE_SECRET_KEY missing locally: the click itself is unaffected
    console.error("Click count unavailable:", error);
  }
}
