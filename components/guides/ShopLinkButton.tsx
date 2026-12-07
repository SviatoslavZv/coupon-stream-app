"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { openInNewTab } from "@/lib/open-in-new-tab";

/**
 * The "View product at …" button of a guide item. A button, not a link:
 * crawlers don't follow it, so the affiliate network only sees clicks from people.
 * Each click is sent to Google Analytics as a shop_link_click event.
 */
export default function ShopLinkButton({
  url,
  label,
  linkId,
  storeName,
  productTitle,
}: {
  url: string;
  label: string;
  linkId: string;
  storeName: string;
  productTitle: string;
}) {
  const handleClick = () => {
    sendGAEvent("event", "shop_link_click", {
      event_category: "Guide",
      event_label: productTitle,
      link_id: linkId,
      store_name: storeName,
    });
    openInNewTab(url);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex cursor-pointer items-center justify-center rounded-full bg-coupon-dark px-5 py-2.5 text-sm font-bold text-white transition hover:bg-coupon"
    >
      {label}
    </button>
  );
}
