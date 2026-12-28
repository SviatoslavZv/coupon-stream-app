import Link from "next/link";
import { formatShortDate, pluralize } from "@/lib/utils";

/**
 * A short coupon card on category and brand pages: store, title, discount.
 * The title leads to the store page, where the coupon itself is opened.
 */
export default function CouponSummaryCard({
  coupon,
  storeOfferCount,
}: {
  /** All live offers of the store here: more than one adds "See all N offers" */
  storeOfferCount?: number;
  coupon: {
    discountLabel: string;
    title: string;
    storeName: string;
    storeSlug: string;
    /** Shown as a link to the brand page; leave out on the brand page itself. */
    brand?: string | null;
    brandSlug?: string | null;
    /** When we last checked it by hand: the same "Verified" mark as the store page */
    lastVerifiedAt?: string | null;
  };
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4 transition hover:shadow-md">
      <div className="flex-1">
        <span className="font-mono text-xs uppercase tracking-wide text-ink/80">
          {coupon.storeName}
          {coupon.brand && coupon.brandSlug && (
            <>
              {" · "}
              <Link
                href={`/brand/${coupon.brandSlug}`}
                className="text-coupon-dark hover:underline"
              >
                {coupon.brand}
              </Link>
            </>
          )}
        </span>
        {coupon.lastVerifiedAt && (
          // A date, not "2 days ago": the page is cached, a date stays true
          <span className="ml-2 inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
            ✓ Verified {formatShortDate(coupon.lastVerifiedAt)}
          </span>
        )}
        <Link
          href={`/store/${coupon.storeSlug}`}
          className="block hover:underline"
        >
          <h2 className="font-medium text-ink hover:text-coupon-dark">
            {coupon.title}
          </h2>
        </Link>
        {storeOfferCount !== undefined && storeOfferCount > 1 && (
          <Link
            href={`/store/${coupon.storeSlug}`}
            className="mt-1 inline-block text-xs font-semibold text-coupon-dark hover:underline"
          >
            See all {pluralize(storeOfferCount, "offer")} at {coupon.storeName}{" "}
            →
          </Link>
        )}
      </div>
      <span className="font-display text-lg font-black uppercase text-coupon-dark">
        {coupon.discountLabel}
      </span>
    </div>
  );
}
