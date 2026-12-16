import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { searchAmazonProducts, type AmazonProduct } from "@/lib/partnerboost";
import { suggestTaxonomy } from "@/lib/amazon-taxonomy";
import { buildProductTitle, safeImportReturnTo } from "@/lib/amazon-import";
import { getImportedAsins } from "@/lib/amazon-imported";
import { getGuidesForAdmin } from "@/lib/admin-guides";
import { importAmazonProductLink } from "@/lib/actions/amazon-import";
import { ASIN_PATTERN } from "@/lib/constants/amazon";
import { getBrands } from "@/lib/brands";
import AmazonLinkForm from "@/components/admin/AmazonLinkForm";
import { FORM_ERROR_CLASS } from "@/components/admin/form-styles";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";
import AmazonProductSummary, {
  BackToImportLink,
} from "@/components/admin/AmazonProductSummary";

type Preparation =
  | { ok: true; product: AmazonProduct; title: string; brand: string | null }
  | { ok: false; product: AmazonProduct | null; message: string };

async function prepareLink(asin: string): Promise<Preparation> {
  try {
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
    if (product.commissionPercent === null) {
      return {
        ok: false,
        product,
        message: "This product pays no commission. Skip it.",
      };
    }
    if (!product.inStock) {
      return { ok: false, product, message: "This product is out of stock." };
    }

    const suggestion = suggestTaxonomy(
      product,
      (await getBrands()).map((brand) => brand.label),
    );
    return {
      ok: true,
      product,
      title: buildProductTitle(product, suggestion),
      brand: suggestion.brand,
    };
  } catch (error) {
    return {
      ok: false,
      product: null,
      message: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export default async function ImportAmazonLinkPage(
  props: PageProps<"/admin/amazon-import/link/[asin]">,
) {
  await requireAdmin();

  const { asin: rawAsin } = await props.params;
  const asin = rawAsin.toUpperCase();
  if (!ASIN_PATTERN.test(asin)) {
    notFound();
  }

  const { returnTo: rawReturnTo, guide: rawGuide } = await props.searchParams;
  const returnTo = safeImportReturnTo(
    Array.isArray(rawReturnTo) ? rawReturnTo[0] : rawReturnTo,
  );
  const requestedGuide = Array.isArray(rawGuide) ? rawGuide[0] : rawGuide;

  const [preparation, guides, imported, brands] = await Promise.all([
    prepareLink(asin),
    getGuidesForAdmin(),
    getImportedAsins([asin]),
    getBrands(),
  ]);
  const { product } = preparation;
  const inCatalog = imported.links.has(asin);
  const guideOptions = guides.map(({ id, title, isPublished, itemCount }) => ({
    id,
    title,
    isPublished,
    itemCount,
  }));
  // Preselect the target guide from the import page, if it still exists
  const targetGuideId = guideOptions.find(
    (guide) => guide.id === requestedGuide,
  )?.id;

  return (
    <AdminPage width="form">
      <BackToImportLink href={returnTo} />

      <AdminPageHeader title="Add Amazon Product" />

      {product && (
        <AmazonProductSummary
          product={product}
          checkLabel="Check on Amazon ↗"
          details={
            <>
              {product.asin} · commission {product.commissionPercent ?? 0}% ·{" "}
              {product.couponPercent
                ? `coupon ${product.couponPercent}%`
                : "no coupon"}{" "}
              · ★ {product.rating ?? "—"} (
              {product.reviews.toLocaleString("en-US")})
            </>
          }
        />
      )}

      {inCatalog && (
        <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-800">
          This product is already in the catalog. Saving will only add it to the
          selected guide.
        </p>
      )}

      {preparation.ok ? (
        <AmazonLinkForm
          action={importAmazonProductLink}
          brands={brands}
          guideOptions={guideOptions}
          initialValues={{
            title: preparation.title,
            brand: preparation.brand,
            guideId: targetGuideId,
          }}
          hiddenFields={{
            asin,
            returnTo,
            commissionRate: String(preparation.product.commissionPercent ?? ""),
            ...(preparation.product.couponPercent
              ? { couponPercent: String(preparation.product.couponPercent) }
              : {}),
            ...(preparation.product.imageUrl
              ? { imageUrl: preparation.product.imageUrl }
              : {}),
          }}
        />
      ) : (
        <p className={FORM_ERROR_CLASS}>{preparation.message}</p>
      )}
    </AdminPage>
  );
}
