import Link from "next/link";
import CouponSummaryCard from "@/components/coupons/CouponSummaryCard";
import ShowMore from "@/components/ui/ShowMore";
import { SHOWCASE_LIMITS } from "@/lib/showcase";

type ShowcaseCoupon = Parameters<typeof CouponSummaryCard>[0]["coupon"] & {
  id: string;
};

/**
 * One card per store, best store first (lib/showcase.ts bestPerStore). The
 * first cards show at once, the rest wait behind "Show more" but stay in the
 * HTML. Each card says how many offers its store has and leads there.
 */
export default function StoreShowcaseList({
  coupons,
  offerCounts,
  emptyText,
  clearHref,
}: {
  /** One coupon per store, in order */
  coupons: readonly ShowcaseCoupon[];
  /** Live offers per store slug, for "See all N offers" */
  offerCounts: ReadonlyMap<string, number>;
  emptyText: string;
  /** The page without filters */
  clearHref: string;
}) {
  if (coupons.length === 0) {
    return (
      <div className="mt-8 text-ink/80">
        <p>{emptyText}</p>
        <Link
          href={clearHref}
          className="mt-2 inline-block text-coupon-dark hover:underline"
        >
          Clear filters
        </Link>
      </div>
    );
  }

  const card = (coupon: ShowcaseCoupon) => (
    <CouponSummaryCard
      key={coupon.id}
      coupon={coupon}
      storeOfferCount={offerCounts.get(coupon.storeSlug)}
    />
  );
  const first = coupons.slice(0, SHOWCASE_LIMITS.firstShown);
  const more = coupons.slice(SHOWCASE_LIMITS.firstShown);

  return (
    <div className="mt-8 flex flex-col gap-3">
      {first.map(card)}
      {more.length > 0 && (
        <ShowMore count={more.length} label="stores">
          {more.map(card)}
        </ShowMore>
      )}
    </div>
  );
}
