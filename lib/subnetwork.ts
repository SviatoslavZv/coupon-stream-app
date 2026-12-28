// lib/subnetwork.ts
//
// A sub-network (Sovrn Commerce, Skimlinks) pays for clicks to stores we have
// no program with: it holds the programs itself. Such a click used to go to the
// store's own site with no commission (lib/redirect.ts, the website_url fallback).
// With a sub-network key it goes through the sub-network's redirect instead; if
// the sub-network cannot earn on that store, it sends the visitor on to the very
// same address, so the visitor always lands where they meant to.
//
// Coupon sites usually add the sub-network's script to every page, which rewrites
// links in the browser. We wrap on the server, at /api/go, as with every other
// link: no third-party script in our pages, the key never in a page, and only
// clicks that passed the click check reach the sub-network.

/** The sub-network accounts that are set up (lib/server-env.ts); both empty → off */
export interface SubnetworkKeys {
  /** Sovrn Commerce: Settings → the site's API key */
  sovrnKey?: string;
  /** Skimlinks: the publisher ID with the site, e.g. 123456X1234567 */
  skimlinksId?: string;
}

const SOVRN_REDIRECT = "https://redirect.viglink.com/";
const SKIMLINKS_REDIRECT = "https://go.skimresources.com/";
const MAX_LABEL_LENGTH = 50;

/** The store's slug as a report label: letters, digits and dashes only */
function reportLabel(storeSlug: string): string {
  return storeSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, MAX_LABEL_LENGTH);
}

/**
 * The sub-network's address for a click to the store's own site, labelled with
 * the store for the sub-network's reports. Sovrn first if both are set.
 * Null when no sub-network is set up: the click goes to the site as before.
 */
export function subnetworkUrl(
  storeUrl: string,
  storeSlug: string,
  keys: SubnetworkKeys,
): string | null {
  const label = reportLabel(storeSlug);

  if (keys.sovrnKey) {
    const url = new URL(SOVRN_REDIRECT);
    url.searchParams.set("key", keys.sovrnKey);
    url.searchParams.set("u", storeUrl);
    if (label) url.searchParams.set("cuid", label);
    return url.toString();
  }

  if (keys.skimlinksId) {
    const url = new URL(SKIMLINKS_REDIRECT);
    url.searchParams.set("id", keys.skimlinksId);
    url.searchParams.set("xs", "1");
    url.searchParams.set("url", storeUrl);
    if (label) url.searchParams.set("xcust", label);
    return url.toString();
  }

  return null;
}
