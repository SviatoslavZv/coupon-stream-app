import { notFound } from "next/navigation";
import { getCouponById } from "@/lib/coupons";
import { getStoreOptions } from "@/lib/stores";
import { getBrands } from "@/lib/brands";
import { deleteCoupon, updateCoupon } from "@/lib/actions/coupons";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  ADMIN_ROUTES,
  RETURN_TO_PARAM,
  safeAdminReturnTo,
} from "@/lib/constants/admin";
import CouponForm from "@/components/admin/CouponForm";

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

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="mb-6 font-display text-2xl font-black text-ink">
        Edit Coupon
      </h1>
      <CouponForm
        action={updateCoupon}
        brands={brands}
        storeOptions={storeOptions}
        hiddenFields={{ [RETURN_TO_PARAM]: returnTo }}
        initialValues={{
          id: coupon.id,
          storeId: coupon.store_id,
          type: coupon.type,
          discountLabel: coupon.discount_label,
          title: coupon.title,
          code: coupon.code ?? undefined,
          description: coupon.description,
          expiresAt: coupon.expires_at,
          category: coupon.category,
          subcategory: coupon.subcategory,
          gender: coupon.gender,
          brand: coupon.brand,
          affiliateLink: coupon.affiliate_link,
          imageUrl: coupon.image_url,
        }}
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
          className="text-xs font-semibold text-coupon hover:text-coupon/70"
        >
          Delete coupon
        </ConfirmSubmitButton>
      </form>
    </div>
  );
}
