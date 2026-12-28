// components/layout/AffiliateNotice.tsx
//
// The commission disclosure, next to the offers it is about. The FTC wants it
// near the affiliate links, not only in the footer; leaders put the same line
// above their first offers (CouponFollow). One text for the whole site: store
// pages, guides, and the category and brand pages that lead to them. Pages
// without offers (About, Contact, legal) do not show it.

export const AFFILIATE_NOTICE =
  "We may earn a commission when you buy through links on this page. This does not change the price you pay.";

export default function AffiliateNotice({
  className = "",
}: {
  /** Spacing from the page around it */
  className?: string;
}) {
  return (
    <p
      className={`rounded-xl bg-paper px-4 py-2 text-xs text-ink/70 ${className}`}
    >
      {AFFILIATE_NOTICE}
    </p>
  );
}
