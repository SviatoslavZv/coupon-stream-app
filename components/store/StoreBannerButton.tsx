"use client";

import ExternalImage from "@/components/ui/ExternalImage";
import { openInNewTab } from "@/lib/open-in-new-tab";
import { bannerClickPath } from "@/lib/click-target";
import { useTrackersAllowed } from "@/lib/use-trackers-allowed";

/**
 * The store's banner, desktop only. A button, not a link to the network: crawlers
 * don't follow it, and the click goes through our server (/api/go), which gives the
 * affiliate address only to a person clicking on this page.
 *
 * The picture comes from the network, which counts the view and may set its own
 * cookie, so like GA and Clarity it is shown only outside Europe
 * (lib/analytics-region.ts). Until the browser decides, the banner's place is
 * kept (when its size is known), so the coupons below do not jump for most visitors.
 */
export default function StoreBannerButton({
  storeSlug,
  storeName,
  bannerUrl,
  width,
  height,
}: {
  storeSlug: string;
  storeName: string;
  bannerUrl: string;
  /** Measured in the admin; unknown for banners saved before that */
  width?: number | null;
  height?: number | null;
}) {
  const allowed = useTrackersAllowed();
  if (allowed === false) return null;

  if (allowed === null) {
    return width && height ? (
      <div
        aria-hidden="true"
        className="mb-6 hidden w-full md:block"
        style={{ aspectRatio: `${width} / ${height}` }}
      />
    ) : null;
  }

  return (
    <button
      type="button"
      onClick={() => openInNewTab(bannerClickPath(storeSlug))}
      aria-label={`${storeName} offers (opens the store in a new tab)`}
      className="mb-6 hidden w-full cursor-pointer overflow-hidden rounded-2xl border border-line/60 md:block"
    >
      {/* Not eager: React would then preload it from every page linking here, and banner URLs count impressions */}
      <ExternalImage
        src={bannerUrl}
        alt={`${storeName} promotional banner`}
        width={width}
        height={height}
        className="w-full object-cover"
      />
    </button>
  );
}
