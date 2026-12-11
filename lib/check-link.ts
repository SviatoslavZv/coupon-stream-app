// lib/check-link.ts

import { amazonProductUrl } from "@/lib/constants/amazon";
import { extractDestinationUrl } from "@/lib/network-links";

/** A link the admin opens to check an offer by eye. */
export interface CheckLink {
  href: string;
  label: string;
}

/** The store fields the check link needs. */
export interface CheckLinkStore {
  name: string;
  website_url: string | null;
}

/**
 * A direct link for checking a product or offer on the store's own site: never an
 * affiliate one, so checking adds no clicks in the networks.
 * Amazon product → its Amazon page; deep link → the page inside it; otherwise the store's homepage.
 */
export function directCheckLink(
  affiliateUrl: string | null,
  asin: string | null,
  store: CheckLinkStore | null,
): CheckLink | null {
  const storeName = store?.name ?? "store";

  if (asin) {
    return { href: amazonProductUrl(asin), label: `Check at ${storeName} ↗` };
  }

  const destination = affiliateUrl ? extractDestinationUrl(affiliateUrl) : null;
  if (destination) {
    return { href: destination, label: `Check at ${storeName} ↗` };
  }

  if (store?.website_url) {
    return { href: store.website_url, label: `${storeName} website ↗` };
  }

  return null;
}
