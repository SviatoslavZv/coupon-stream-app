import { z } from "zod";
import { getStoreSiteOptions } from "@/lib/stores";
import { getBrands } from "@/lib/brands";
import { getAllCouponsForAdmin, getCouponById } from "@/lib/coupons";
import { createCoupon } from "@/lib/actions/coupons";
import { DUPLICATE_PARAM } from "@/lib/constants/admin";
import NewCouponForm from "@/components/admin/NewCouponForm";
import type { CouponFormValues } from "@/components/admin/CouponForm";

/**
 * The fields of the coupon to copy, without its id and expiry date:
 * a duplicate is a new coupon, and its end date must be set again.
 */
async function duplicateValues(
  from: string | string[] | undefined,
): Promise<CouponFormValues | undefined> {
  const id = z.uuid().safeParse(from);
  if (!id.success) return undefined;

  const coupon = await getCouponById(id.data);
  if (!coupon) return undefined;

  return {
    storeId: coupon.store_id,
    type: coupon.type,
    discountLabel: coupon.discount_label,
    title: coupon.title,
    code: coupon.code ?? undefined,
    description: coupon.description,
    category: coupon.category,
    subcategory: coupon.subcategory,
    gender: coupon.gender,
    brand: coupon.brand,
    affiliateLink: coupon.affiliate_link,
    imageUrl: coupon.image_url,
  };
}

export default async function NewCouponPage(
  props: PageProps<"/admin/coupons/new">,
) {
  const from = (await props.searchParams)[DUPLICATE_PARAM];
  const [storeOptions, brands, coupons, copied] = await Promise.all([
    getStoreSiteOptions(),
    getBrands(),
    getAllCouponsForAdmin(),
    duplicateValues(from),
  ]);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="mb-6 font-display text-2xl font-black text-ink">
        {copied ? "Duplicate Coupon" : "Add Coupon"}
      </h1>

      <NewCouponForm
        action={createCoupon}
        brands={brands}
        storeOptions={storeOptions}
        activeCoupons={coupons}
        initialValues={copied}
      />
    </div>
  );
}
