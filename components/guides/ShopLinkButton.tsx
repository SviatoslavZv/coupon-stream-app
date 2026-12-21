"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { openInNewTab } from "@/lib/open-in-new-tab";
import { buttonClass } from "@/components/ui/button-styles";

/**
 * The "View product at …" button of a guide item. A button, not a link: crawlers
 * don't follow it. It opens our /api/go, never the network directly: the affiliate
 * address stays on the server, out of the page and its data.
 * Each click is sent to Google Analytics as a shop_link_click event.
 */
export default function ShopLinkButton({
  href,
  label,
  linkId,
  storeName,
  productTitle,
}: {
  /** Our /api/go address of this product (linkClickPath) */
  href: string;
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
    openInNewTab(href);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={buttonClass("primary", "lg", "cursor-pointer")}
    >
      {label}
    </button>
  );
}
