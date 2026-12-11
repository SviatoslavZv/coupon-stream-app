import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBrandBySlug } from "@/lib/brands";
import { getCouponsByBrand, extractCategoryOptions } from "@/lib/coupons";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import BrandStructuredData from "@/components/seo/BrandStructuredData";
import { buildPageMetadata, notFoundMetadata } from "@/lib/metadata";
import SitePage from "@/components/layout/SitePage";
import FilterRow from "@/components/coupons/FilterRow";
import ListingHeader from "@/components/coupons/ListingHeader";
import CouponSummaryList from "@/components/coupons/CouponSummaryList";
import { buildFilterHref } from "@/lib/filter-url";
import { pluralize } from "@/lib/utils";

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

  const allCoupons = await getCouponsByBrand(brand.label, {});
  const now = new Date();
  const monthYear = now.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  // Short month in the title keeps it under ~60 characters with the " | CouponCreek" suffix
  const shortMonthYear = now.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  return buildPageMetadata({
    title: `${brand.label} Coupons & Deals ${shortMonthYear}`,
    description: `${allCoupons.length} active ${brand.label} deals across top department stores for ${monthYear}. Compare ${brand.label} offers in one place on CouponCreek.`,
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

  const allBrandCoupons = await getCouponsByBrand(brand.label, {});
  const categoryOptions = extractCategoryOptions(allBrandCoupons);

  const hasActiveFilters = Boolean(category);

  const displayedCoupons = hasActiveFilters
    ? await getCouponsByBrand(brand.label, { category })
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
        lead={`${pluralize(displayedCoupons.length, "offer")} across department stores`}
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
