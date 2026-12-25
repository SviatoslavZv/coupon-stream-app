import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBrandBySlug } from "@/lib/brands";
import { extractCategoryOptions, getCouponsByBrand } from "@/lib/coupons";
import { filterBrandCoupons } from "@/lib/coupon-filters";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import BrandStructuredData from "@/components/seo/BrandStructuredData";
import { buildPageMetadata, notFoundMetadata } from "@/lib/metadata";
import SitePage from "@/components/layout/SitePage";
import FilterRow from "@/components/coupons/FilterRow";
import ListingHeader from "@/components/coupons/ListingHeader";
import CouponSummaryList from "@/components/coupons/CouponSummaryList";
import { buildFilterHref } from "@/lib/filter-url";
import { pluralize } from "@/lib/utils";
import {
  buildPageSnippet,
  snippetMonths,
  storesPhrase,
} from "@/lib/page-snippet";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const brand = await getBrandBySlug(slug);

  if (!brand) {
    return notFoundMetadata("Brand Not Found");
  }

  const allCoupons = await getCouponsByBrand(brand.label);
  const { title, description } = buildPageSnippet({
    name: brand.label,
    coupons: allCoupons,
    namesStores: true,
    ...snippetMonths(),
  });

  return buildPageMetadata({
    title,
    description,
    path: `/brand/${brand.slug}`,
    // Filtered versions repeat the main page: keep only the main one in search
    noindex: Object.keys(query).length > 0,
  });
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { slug } = await params;
  const { category } = await searchParams;

  const brand = await getBrandBySlug(slug);

  if (!brand) {
    notFound();
  }

  const allBrandCoupons = await getCouponsByBrand(brand.label);
  const categoryOptions = extractCategoryOptions(allBrandCoupons);

  const hasActiveFilters = Boolean(category);

  // One database query per brand: the category filter works on the loaded list
  const displayedCoupons = hasActiveFilters
    ? filterBrandCoupons(allBrandCoupons, category)
    : allBrandCoupons;

  const basePath = `/brand/${slug}`;

  return (
    <SitePage width="wide">
      <BrandStructuredData
        brandName={brand.label}
        brandSlug={slug}
        coupons={displayedCoupons}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Brands", href: "/brands" },
          { label: brand.label },
        ]}
      />

      <ListingHeader
        title={`${brand.label} Deals`}
        lead={`${pluralize(displayedCoupons.length, "offer")} ${storesPhrase(
          displayedCoupons.map((coupon) => coupon.storeName),
          false,
        )}`.trim()}
        clearHref={hasActiveFilters ? basePath : null}
        clearLabel="Clear filter"
      />

      <div className="mt-6">
        <FilterRow
          label="Category"
          options={categoryOptions}
          active={category}
          hrefFor={(value) =>
            buildFilterHref(basePath, { category }, "category", value)
          }
        />
      </div>

      <CouponSummaryList
        coupons={displayedCoupons}
        emptyText="No offers found for this category."
        clearHref={basePath}
      />
    </SitePage>
  );
}
