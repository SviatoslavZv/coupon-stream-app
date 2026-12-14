// lib/redirect.ts

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { firstHttpsUrl, isHttpsUrl } from "@/lib/utils";

const CouponIdSchema = z.uuid();

export interface RedirectTarget {
  url: string;
  /** The coupon the click counts for: null when the address named none or a wrong one */
  couponId: string | null;
}

/**
 * Where a "Get Deal" click goes: the coupon's own link, else the store's affiliate link,
 * else the store's site. A link that is not a whole https address is skipped, so a
 * broken field never sends a visitor nowhere.
 */
export async function getStoreRedirectUrl(
  slug: string,
  couponParam: string | null,
): Promise<RedirectTarget | null> {
  const supabase = await createClient();

  const { data: store, error } = await supabase
    .from("stores")
    .select("id, affiliate_link, website_url")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch redirect info: ${error.message}`);
  }

  if (!store) {
    return null;
  }

  // Not a UUID: someone typed or cut the address, there is no coupon to look up
  const parsedId = CouponIdSchema.safeParse(couponParam);
  let couponId: string | null = null;
  let couponLink: string | null = null;

  if (parsedId.success) {
    // Only a coupon of this store: /api/go/a?coupon=<a coupon of store b> is not counted
    const { data: coupon, error: couponError } = await supabase
      .from("coupons")
      .select("id, affiliate_link")
      .eq("id", parsedId.data)
      .eq("store_id", store.id)
      .maybeSingle();

    if (couponError) {
      console.error(`Failed to fetch coupon link: ${couponError.message}`);
    } else if (coupon) {
      couponId = coupon.id;
      couponLink = coupon.affiliate_link;
      if (couponLink && !isHttpsUrl(couponLink)) {
        console.error(
          `Coupon ${coupon.id} has a broken link, using the store link`,
        );
      }
    }
  }

  const url = firstHttpsUrl([
    couponLink,
    store.affiliate_link,
    store.website_url,
  ]);

  return url ? { url, couponId } : null;
}

export async function recordClick(couponId: string): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase.rpc("increment_coupon_click", {
    coupon_id_input: couponId,
  });

  if (error) {
    console.error(`Failed to record click: ${error.message}`);
  }
}
