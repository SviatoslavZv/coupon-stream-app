import { notFound } from "next/navigation";
import { getCouponById } from "@/lib/admin-coupons";
import { getStoreOptions } from "@/lib/admin-stores";
import { getBrands } from "@/lib/brands";
import { deleteCoupon, updateCoupon } from "@/lib/actions/coupons";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  ADMIN_ROUTES,
  RETURN_TO_PARAM,
  safeAdminReturnTo,
} from "@/lib/constants/admin";
import CouponForm from "@/components/admin/CouponForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CheckLinkAnchor from "@/components/admin/CheckLinkAnchor";
import { directCheckLink } from "@/lib/check-link";
import { actionClass } from "@/components/ui/button-styles";
import AdminPage from "@/components/admin/AdminPage";
import { couponFormValues } from "@/lib/coupon-form-values";

export default async function EditCouponPage(
  props: PageProps<"/admin/coupons/[id]/edit">,
) {
  const { id } = await props.params;
  const returnTo = safeAdminReturnTo(
    (await props.searchParams)[RETURN_TO_PARAM],
    ADMIN_ROUTES.coupons,
  );

  const [coupon, storeOptions, brands] = await Promise.all([
    getCouponById(id),
    getStoreOptions(),
    getBrands(),
  ]);

  if (!coupon) {
    notFound();
  }

  const checkLink = directCheckLink(
    coupon.affiliate_link,
    coupon.asin,
    coupon.stores,
  );

  return (
    <AdminPage width="form">
      <AdminPageHeader title="Edit Coupon">
        {checkLink && <CheckLinkAnchor link={checkLink} />}
      </AdminPageHeader>
      <CouponForm
        action={updateCoupon}
        brands={brands}
        storeOptions={storeOptions}
        hiddenFields={{ [RETURN_TO_PARAM]: returnTo }}
        initialValues={couponFormValues(coupon)}
      />

      {/* Outside the coupon form: a form cannot hold another form */}
      <form
        action={deleteCoupon}
        className="mt-10 rounded-xl border border-coupon/30 p-4"
      >
        <input type="hidden" name="id" value={coupon.id} />
        <p className="mb-3 text-xs text-ink/60">
          Delete only duplicates and mistakes. A finished offer should expire
          instead: it stays on the store page as expired and goes away by itself
          after 60 days.
        </p>
        <ConfirmSubmitButton
          message={`Delete the coupon "${coupon.title}"? This cannot be undone.`}
          className={actionClass("danger")}
        >
          Delete coupon
        </ConfirmSubmitButton>
      </form>
    </AdminPage>
  );
}
