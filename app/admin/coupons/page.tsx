import type { Metadata } from "next";
import Link from "next/link";
import { getAllCouponsForAdmin } from "@/lib/coupons";
import { getStoreOptions } from "@/lib/stores";
import { activeFilterParams, filterAdminCoupons } from "@/lib/admin-filters";
import {
  COUPON_STATUS_FILTERS,
  COUPON_STATUS_LABELS,
  parseAdminCouponFilters,
} from "@/lib/schemas/admin-filters";
import { isCouponExpired, isCouponStarted } from "@/lib/utils";
import {
  expireCoupon,
  markCouponVerified,
  startCouponNow,
} from "@/lib/actions/coupons";
import {
  ADMIN_ROUTES,
  RETURN_TO_PARAM,
  withQuery,
} from "@/lib/constants/admin";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminFilterBar from "@/components/admin/AdminFilterBar";
import AdminTableFrame from "@/components/admin/AdminTableFrame";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  buttonClass,
  QUIET_ACTION_CLASS,
  DANGER_ACTION_CLASS,
} from "@/components/ui/button-styles";
import ExternalImage from "@/components/ui/ExternalImage";
import CheckLinkAnchor from "@/components/admin/CheckLinkAnchor";
import AdminPage from "@/components/admin/AdminPage";

/** A small pill under the date: Expired, Starts … */
const STATUS_BADGE_CLASS =
  "mt-1 block w-fit rounded-full px-2 py-0.5 font-sans text-xs font-medium";

export const metadata: Metadata = {
  title: "Coupons",
};

const STATUS_OPTIONS = COUPON_STATUS_FILTERS.map((value) => ({
  value,
  label: COUPON_STATUS_LABELS[value],
}));

export default async function AdminCouponsPage(
  props: PageProps<"/admin/coupons">,
) {
  const filters = parseAdminCouponFilters(await props.searchParams);
  const [allCoupons, storeOptions] = await Promise.all([
    getAllCouponsForAdmin(),
    getStoreOptions(),
  ]);

  // Edit links remember this filtered list, so a save brings you back to it
  const backParams = activeFilterParams(filters);
  const backTo = withQuery(ADMIN_ROUTES.coupons, backParams);
  const editHref = (id: string) =>
    Object.keys(backParams).length > 0
      ? withQuery(ADMIN_ROUTES.couponEdit(id), { [RETURN_TO_PARAM]: backTo })
      : ADMIN_ROUTES.couponEdit(id);

  const coupons = filterAdminCoupons(allCoupons, filters).sort((a, b) => {
    const storeCompare = a.storeName.localeCompare(b.storeName);
    if (storeCompare !== 0) return storeCompare;
    return a.title.localeCompare(b.title);
  });

  return (
    <AdminPage width="wide">
      <AdminPageHeader title="Coupons" count={allCoupons.length}>
        <Link href={ADMIN_ROUTES.couponNew} className={buttonClass("primary")}>
          + Add Coupon
        </Link>
      </AdminPageHeader>

      <AdminFilterBar
        action={ADMIN_ROUTES.coupons}
        query={filters.q}
        queryPlaceholder="Title, code or discount…"
        stores={storeOptions}
        store={filters.store}
        select={{
          name: "status",
          label: "Status",
          value: filters.status,
          options: STATUS_OPTIONS,
        }}
        shown={coupons.length}
        total={allCoupons.length}
      />

      <AdminTableFrame>
        <table>
          <thead>
            <tr>
              <th className="w-14 px-3!">
                <span className="sr-only">Photo</span>
              </th>
              <th>Store</th>
              <th>Label</th>
              <th>Title</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((coupon) => (
              <tr key={coupon.id}>
                <td className="px-3! py-2!">
                  {coupon.imageUrl ? (
                    <ExternalImage
                      src={coupon.imageUrl}
                      alt=""
                      className="h-10 w-10 rounded border border-line object-contain"
                    />
                  ) : (
                    <span
                      className="block h-10 w-10 rounded border border-dashed border-line"
                      title="No photo"
                    />
                  )}
                </td>
                <td className="font-medium text-ink">{coupon.storeName}</td>
                <td className="whitespace-nowrap text-xs font-semibold uppercase text-coupon-dark">
                  {coupon.discountLabel}
                </td>
                <td className="text-ink/80">{coupon.title}</td>
                <td className="whitespace-nowrap font-mono text-ink/60">
                  {coupon.expiresAt}
                  {isCouponExpired(coupon.expiresAt) ? (
                    <span
                      className={`${STATUS_BADGE_CLASS} bg-coupon/10 text-coupon`}
                    >
                      Expired
                    </span>
                  ) : (
                    !isCouponStarted(coupon.startsAt) && (
                      <span
                        className={`${STATUS_BADGE_CLASS} bg-amber-100 text-amber-800`}
                      >
                        Starts {coupon.startsAt}
                      </span>
                    )
                  )}
                </td>
                <td>
                  {/* Two short rows instead of one long one: the table fits without scrolling sideways */}
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex items-center gap-3">
                      {coupon.checkLink && (
                        <CheckLinkAnchor link={coupon.checkLink} compact />
                      )}
                      <form action={markCouponVerified}>
                        <input type="hidden" name="id" value={coupon.id} />
                        <button
                          type="submit"
                          className="text-xs font-medium text-green-600 hover:text-green-700"
                        >
                          Verify
                        </button>
                      </form>
                      <Link
                        href={editHref(coupon.id)}
                        className={QUIET_ACTION_CLASS}
                      >
                        Edit
                      </Link>
                    </div>
                    <div className="flex items-center gap-3">
                      <Link
                        href={ADMIN_ROUTES.couponDuplicate(coupon.id)}
                        className={QUIET_ACTION_CLASS}
                      >
                        Duplicate
                      </Link>
                      {!isCouponStarted(coupon.startsAt) ? (
                        <form action={startCouponNow}>
                          <input type="hidden" name="id" value={coupon.id} />
                          <ConfirmSubmitButton
                            message={`Make "${coupon.title}" live now, before its start date?`}
                            className={`whitespace-nowrap ${QUIET_ACTION_CLASS}`}
                          >
                            Start now
                          </ConfirmSubmitButton>
                        </form>
                      ) : (
                        !isCouponExpired(coupon.expiresAt) && (
                          <form action={expireCoupon}>
                            <input type="hidden" name="id" value={coupon.id} />
                            <ConfirmSubmitButton
                              message={`End "${coupon.title}" today? It moves to the expired list and is deleted after 60 days.`}
                              className={`whitespace-nowrap ${DANGER_ACTION_CLASS}`}
                            >
                              Expire now
                            </ConfirmSubmitButton>
                          </form>
                        )
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8! text-center text-ink/60">
                  No coupons match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </AdminTableFrame>
    </AdminPage>
  );
}
