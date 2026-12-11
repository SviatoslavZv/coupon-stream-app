import { z } from "zod";
import {
  getStoreProductDeepLink,
  getStoreSiteOptions,
  type StoreOption,
} from "@/lib/stores";
import { getBrands, type Brand } from "@/lib/brands";
import { getAllCouponsForAdmin, getCouponById } from "@/lib/coupons";
import { createCoupon } from "@/lib/actions/coupons";
import { DUPLICATE_PARAM } from "@/lib/constants/admin";
import NewCouponForm from "@/components/admin/NewCouponForm";
import type { CouponFormValues } from "@/components/admin/CouponForm";
import {
  parseStoreProductPrefill,
  type StoreProductPrefill,
} from "@/lib/schemas/store-products";
import { buildProductCouponDraft, isUsdSale } from "@/lib/product-coupon";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";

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

/**
 * A sale coupon for one product, filled in from what the bookmarklet read on the product page
 * (Quick add → "Sale coupon"). The link goes to that product page, not the store's homepage.
 */
async function productSaleValues(
  prefill: StoreProductPrefill,
  brands: Brand[],
  stores: StoreOption[],
): Promise<CouponFormValues | undefined> {
  const { store, url, title, image, brand, price, was, currency } = prefill;
  const product = { title: title ?? "", brand, price, was, currency };
  if (!store || !url || !title || !isUsdSale(product)) return undefined;

  return buildProductCouponDraft({
    product,
    storeId: store,
    storeName: stores.find((option) => option.id === store)?.name,
    affiliateLink: await getStoreProductDeepLink(store, url),
    imageUrl: image,
    knownBrands: brands.map((item) => item.label),
  });
}

export default async function NewCouponPage(
  props: PageProps<"/admin/coupons/new">,
) {
  const searchParams = await props.searchParams;
  const [storeOptions, brands, coupons, copied] = await Promise.all([
    getStoreSiteOptions(),
    getBrands(),
    getAllCouponsForAdmin(),
    duplicateValues(searchParams[DUPLICATE_PARAM]),
  ]);
  const productSale = copied
    ? undefined
    : await productSaleValues(
        parseStoreProductPrefill(searchParams),
        brands,
        storeOptions,
      );

  return (
    <AdminPage width="form">
      <AdminPageHeader
        title={
          copied
            ? "Duplicate Coupon"
            : productSale
              ? "Product Sale Coupon"
              : "Add Coupon"
        }
      />

      <NewCouponForm
        action={createCoupon}
        brands={brands}
        storeOptions={storeOptions}
        activeCoupons={coupons}
        initialValues={copied ?? productSale}
      />
    </AdminPage>
  );
}
