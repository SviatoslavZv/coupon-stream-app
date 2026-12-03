import { getStoreOptions } from "@/lib/stores";
import { getBrands } from "@/lib/brands";
import { getAllCouponsForAdmin } from "@/lib/coupons";
import { createCoupon } from "@/lib/actions/coupons";
import NewCouponForm from "@/components/admin/NewCouponForm";

export default async function NewCouponPage() {
    const [storeOptions, brands, coupons] = await Promise.all([
        getStoreOptions(),
        getBrands(),
        getAllCouponsForAdmin(),
    ]);

    return (
        <div className="mx-auto max-w-xl px-4 py-10">
            <h1 className="mb-6 font-display text-2xl font-black text-ink">
                Add Coupon
            </h1>

            <NewCouponForm
                action={createCoupon}
                brands={brands}
                storeOptions={storeOptions}
                activeCoupons={coupons}
            />
        </div>
    );
}