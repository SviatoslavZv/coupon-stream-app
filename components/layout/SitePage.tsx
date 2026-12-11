import type { ReactNode } from "react";

// Page widths of the public site: one name per kind of page.
const WIDTH_CLASS = {
  /** Reading text: legal pages. */
  text: "max-w-2xl",
  /** One column of cards: a store, a guide, the guide list, the sales calendar. */
  column: "max-w-3xl",
  /** Coupons with filters: a category or a brand. */
  wide: "max-w-4xl",
  /** Grids of tiles: home, all stores, brands, categories. */
  grid: "max-w-6xl",
} as const;

export type SitePageWidth = keyof typeof WIDTH_CLASS;

/** The centred frame of a public page, with the same spacing and fade-in everywhere. */
export default function SitePage({
  width,
  children,
}: {
  width: SitePageWidth;
  children: ReactNode;
}) {
  return (
    <div
      className={`mx-auto animate-fade-in-up px-4 py-6 sm:py-10 ${WIDTH_CLASS[width]}`}
    >
      {children}
    </div>
  );
}
