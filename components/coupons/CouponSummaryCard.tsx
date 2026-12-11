import Link from "next/link";

/**
 * A short coupon card on category and brand pages: store, title, discount.
 * The title leads to the store page, where the coupon itself is opened.
 */
export default function CouponSummaryCard({
  coupon,
}: {
  coupon: {
    discountLabel: string;
    title: string;
    storeName: string;
    storeSlug: string;
    /** Shown as a link to the brand page; leave out on the brand page itself. */
    brand?: string | null;
    brandSlug?: string | null;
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
        <Link
          href={`/store/${coupon.storeSlug}`}
          className="block hover:underline"
        >
          <h2 className="font-medium text-ink hover:text-coupon-dark">
            {coupon.title}
          </h2>
        </Link>
      </div>
      <span className="font-display text-lg font-black uppercase text-coupon-dark">
        {coupon.discountLabel}
      </span>
    </div>
  );
}
