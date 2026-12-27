import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBrandBySlug } from "@/lib/brands";
import { extractCategoryOptions, getCouponsByBrand } from "@/lib/coupons";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import ShowcaseStructuredData from "@/components/seo/ShowcaseStructuredData";
import { buildPageMetadata, notFoundMetadata } from "@/lib/metadata";
import SitePage from "@/components/layout/SitePage";
import BrandListing from "@/components/coupons/BrandListing";
import BrandListingView, {
  type BrandListingProps,
} from "@/components/coupons/BrandListingView";
import { buildPageSnippet, snippetMonths } from "@/lib/page-snippet";

/**
 * Brand pages are built on their first visit and then served from the CDN,
 * like store pages. The category filter (?category=…) narrows the list in the
 * browser (BrandListing), so a filtered visit runs no function and no query.
 */
export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const brand = await getBrandBySlug((await params).slug);

  if (!brand) {
    return notFoundMetadata("Brand Not Found");
  }

  const showcase = await getCouponsByBrand(brand.label);
  const { title, description } = buildPageSnippet({
    name: brand.label,
    coupons: showcase.coupons,
    namesStores: true,
    totals: {
      offers: showcase.offerCount,
      storeNames: showcase.stores.map((store) => store.name),
    },
    ...snippetMonths(),
  });

  return buildPageMetadata({
    title,
    description,
    path: `/brand/${brand.slug}`,
  });
}

export default async function BrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const brand = await getBrandBySlug((await params).slug);

  if (!brand) {
    notFound();
  }

  const { coupons, stores, offerCount } = await getCouponsByBrand(brand.label);
  const basePath = `/brand/${brand.slug}`;
  const listing: BrandListingProps = {
    title: `${brand.label} Deals`,
    brandLabel: brand.label,
    basePath,
    coupons,
    stores,
    offerCount,
    categoryOptions: extractCategoryOptions(coupons),
  };

  return (
    <SitePage width="wide">
      <ShowcaseStructuredData
        name={`${brand.label} Promo Codes & Deals`}
        description={`The best ${brand.label} promo codes and deals from ${stores.length} stores.`}
        path={basePath}
        coupons={coupons}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Brands", href: "/brands" },
          { label: brand.label },
        ]}
      />

      {/* The static page shows the unfiltered showcase; the browser then applies the address filter */}
      <Suspense
        fallback={<BrandListingView {...listing} category={undefined} />}
      >
        <BrandListing {...listing} />
      </Suspense>
    </SitePage>
  );
}
