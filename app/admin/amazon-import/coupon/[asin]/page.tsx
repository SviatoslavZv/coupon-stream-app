import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  searchAmazonProducts,
  generateAmazonLinks,
  type AmazonProduct,
} from "@/lib/partnerboost";
import { suggestTaxonomy } from "@/lib/amazon-taxonomy";
import {
  buildAmazonCouponDraft,
  safeImportReturnTo,
  type AmazonCouponDraft,
} from "@/lib/amazon-import";
import { getStoreIdBySlug, getStoreOptions } from "@/lib/admin-stores";
import { importAmazonCoupon } from "@/lib/actions/amazon-import";
import {
  AMAZON_STORE_SLUG,
  AMAZON_STORE_SID,
  ASIN_PATTERN,
} from "@/lib/constants/amazon";
import { getBrands } from "@/lib/brands";
import CouponForm from "@/components/admin/CouponForm";
import { FORM_ERROR_CLASS } from "@/components/admin/form-styles";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";
import AmazonProductSummary, {
  BackToImportLink,
} from "@/components/admin/AmazonProductSummary";

type Preparation =
  | { ok: true; product: AmazonProduct; draft: AmazonCouponDraft }
  | { ok: false; product: AmazonProduct | null; message: string };

async function prepareCoupon(asin: string): Promise<Preparation> {
  try {
    const storeId = await getStoreIdBySlug(AMAZON_STORE_SLUG);
    if (!storeId) {
      return {
        ok: false,
        product: null,
        message: `Create the store with slug "${AMAZON_STORE_SLUG}" first.`,
      };
    }

    const page = await searchAmazonProducts({ asins: [asin] });
    const product = page.products.find((item) => item.asin === asin) ?? null;
    if (!product) {
      return {
        ok: false,
        product: null,
        message:
          "PartnerBoost has no offer for this product, so we cannot earn a commission on it. Choose a product from Amazon Import instead.",
      };
    }
    if (product.couponPercent === null) {
      return {
        ok: false,
        product,
        message: "This product has no Amazon coupon right now.",
      };
    }
    if (product.commissionPercent === null) {
      return {
        ok: false,
        product,
        message: "This product pays no commission. Skip it.",
      };
    }

    const links = await generateAmazonLinks([asin], AMAZON_STORE_SID);
    const affiliateLink = links.get(asin);
    if (!affiliateLink) {
      return {
        ok: false,
        product,
        message:
          "PartnerBoost did not return a link for this product. Try another variant.",
      };
    }

    const draft = buildAmazonCouponDraft({
      product,
      suggestion: suggestTaxonomy(
        product,
        (await getBrands()).map((brand) => brand.label),
      ),
      storeId,
      affiliateLink,
    });
    if (!draft) {
      return {
        ok: false,
        product,
        message: "This product has no Amazon coupon right now.",
      };
    }

    return { ok: true, product, draft };
  } catch (error) {
    return {
      ok: false,
      product: null,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export default async function ImportAmazonCouponPage(
  props: PageProps<"/admin/amazon-import/coupon/[asin]">,
) {
  await requireAdmin();

  const { asin: rawAsin } = await props.params;
  const asin = rawAsin.toUpperCase();
  if (!ASIN_PATTERN.test(asin)) {
    notFound();
  }

  const { returnTo: rawReturnTo } = await props.searchParams;
  const returnTo = safeImportReturnTo(
    Array.isArray(rawReturnTo) ? rawReturnTo[0] : rawReturnTo,
  );

  const [preparation, storeOptions, brands] = await Promise.all([
    prepareCoupon(asin),
    getStoreOptions(),
    getBrands(),
  ]);
  const { product } = preparation;

  return (
    <AdminPage width="form">
      <BackToImportLink href={returnTo} />

      <AdminPageHeader
        title="Add Store Coupon"
        description="Adds a separate coupon to the Amazon store page. To feature this product in a guide, go back and use “Add product” instead."
      />

      {product && (
        <AmazonProductSummary
          product={product}
          checkLabel="Check the coupon on Amazon ↗"
          details={
            <>
              {product.asin} · coupon {product.couponPercent ?? 0}% · commission{" "}
              {product.commissionPercent ?? 0}%
            </>
          }
        />
      )}

      {preparation.ok ? (
        <>
          <p className="mb-4 rounded-lg bg-paper px-3 py-2 text-xs text-ink/70">
            Open the product on Amazon and make sure the coupon is visible
            before saving. All fields below are suggestions, edit anything that
            looks wrong.
          </p>
          <CouponForm
            action={importAmazonCoupon}
            brands={brands}
            storeOptions={storeOptions}
            initialValues={{
              ...preparation.draft,
              imageUrl: preparation.product.imageUrl,
            }}
            hiddenFields={{ asin, returnTo }}
          />
        </>
      ) : (
        <p className={FORM_ERROR_CLASS}>{preparation.message}</p>
      )}
    </AdminPage>
  );
}
