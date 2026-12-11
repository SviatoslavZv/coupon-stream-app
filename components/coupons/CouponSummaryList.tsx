import Link from "next/link";
import CouponSummaryCard from "@/components/coupons/CouponSummaryCard";

type SummaryCoupon = Parameters<typeof CouponSummaryCard>[0]["coupon"] & {
  id: string;
};

/** The list of coupon cards on a category or brand page, or a message with a reset link. */
export default function CouponSummaryList({
  coupons,
  emptyText,
  clearHref,
}: {
  coupons: SummaryCoupon[];
  emptyText: string;
  /** The page without filters. */
  clearHref: string;
}) {
  return (
    <div className="mt-8 flex flex-col gap-3">
      {coupons.length > 0 ? (
        coupons.map((coupon) => (
          <CouponSummaryCard key={coupon.id} coupon={coupon} />
        ))
      ) : (
        <div className="text-ink/80">
          <p>{emptyText}</p>
          <Link
            href={clearHref}
            className="mt-2 inline-block text-coupon-dark hover:underline"
          >
            Clear filters
          </Link>
        </div>
      )}
    </div>
  );
}
