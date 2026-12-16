import type { AdminCouponRow } from "@/lib/admin-coupons";
import { formatShortDate, isCouponStarted } from "@/lib/utils";

/** The store's live coupons under the store field, so a duplicate is seen before saving. */
export default function ActiveCouponsHint({
  coupons,
}: {
  /** Live coupons of the chosen store only */
  coupons: AdminCouponRow[];
}) {
  if (coupons.length === 0) {
    return (
      <p className="text-xs text-ink/50">
        No live or scheduled coupons at this store yet.
      </p>
    );
  }

  return (
    <details className="rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink/80">
      <summary className="cursor-pointer font-medium text-ink">
        Live and scheduled coupons at this store ({coupons.length}): check for
        duplicates
      </summary>
      <ul className="mt-2 flex flex-col gap-1">
        {coupons.map((coupon) => (
          <li key={coupon.id} className="flex justify-between gap-3">
            <span>
              <span className="font-semibold">{coupon.discountLabel}</span> ·{" "}
              {coupon.title}
            </span>
            <span className="shrink-0 text-ink/50">
              {coupon.startsAt && !isCouponStarted(coupon.startsAt)
                ? `${formatShortDate(coupon.startsAt)} – `
                : "until "}
              {formatShortDate(coupon.expiresAt)}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
