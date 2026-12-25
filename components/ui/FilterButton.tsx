"use client";

import { chipClass } from "@/components/ui/button-styles";

/**
 * A filter chip on category and brand pages. A button, not a link: crawlers follow
 * every <a href>, and links to all filter combinations turned into thousands of
 * near-empty pages for them.
 *
 * The click only changes the address (history.pushState, which Next.js follows
 * through useSearchParams): the page already has every coupon and narrows the
 * list in the browser, so there is no request to the server at all. Back and
 * forward still step through the filters.
 */
export default function FilterButton({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => window.history.pushState(null, "", href)}
      className={chipClass(active)}
    >
      {children}
    </button>
  );
}
