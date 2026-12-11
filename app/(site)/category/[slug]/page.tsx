import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CATEGORIES } from "@/lib/constants/taxonomy";
import { getCouponsByCategory, extractFilterOptions } from "@/lib/coupons";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import CategoryStructuredData from "@/components/seo/CategoryStructuredData";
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
  const lowerSlug = slug.toLowerCase();
  const category = CATEGORIES.find((c) => c.slug === lowerSlug);

  if (!category) {
    return notFoundMetadata("Category Not Found");
  }

  const allCoupons = await getCouponsByCategory(lowerSlug, {});
  const monthYear = new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return buildPageMetadata({
    title: `${category.label} Deals & Promo Codes — ${monthYear}`,
    description: `${allCoupons.length} active ${category.label.toLowerCase()} deals and coupons across top department stores for ${monthYear}. Compare offers on CouponCreek.`,
    path: `/category/${lowerSlug}`,
    // Filtered versions repeat the main page: keep only the main one in search
    noindex: Object.keys(query).length > 0,
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    subcategory?: string;
    gender?: string;
    brand?: string;
  }>;
}) {
  const { slug } = await params;
  const filters = await searchParams;

  const category = CATEGORIES.find((c) => c.slug === slug.toLowerCase());

  if (!category) {
    notFound();
  }

  const allCategoryCoupons = await getCouponsByCategory(slug, {});
  const filterOptions = extractFilterOptions(allCategoryCoupons);

  // Is at least one filter active?
  const hasActiveFilters = Boolean(
    filters.subcategory || filters.gender || filters.brand,
  );

  const displayedCoupons = hasActiveFilters
    ? await getCouponsByCategory(slug, filters)
    : allCategoryCoupons;

  const basePath = `/category/${slug}`;
  const filterHref = (key: string, value: string) =>
    buildFilterHref(basePath, filters, key, value);

  return (
    <SitePage width="wide">
      <CategoryStructuredData
        categoryName={category.label}
        categorySlug={slug}
        coupons={displayedCoupons}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/categories" },
          { label: category.label },
        ]}
      />

      <ListingHeader
        title={`${category.label} Deals`}
        lead={`${pluralize(displayedCoupons.length, "offer")} found`}
        clearHref={hasActiveFilters ? basePath : null}
        clearLabel="Clear all filters"
      />

      <div className="mt-6 flex flex-col gap-3">
        <FilterRow
          label="Subcategory"
          options={filterOptions.subcategories}
          active={filters.subcategory}
          hrefFor={(value) => filterHref("subcategory", value)}
        />
        <FilterRow
          label="Gender"
          options={filterOptions.genders}
          active={filters.gender}
          hrefFor={(value) => filterHref("gender", value)}
        />
        <FilterRow
          label="Brand"
          options={filterOptions.brands}
          active={filters.brand}
          hrefFor={(value) => filterHref("brand", value)}
        />
      </div>

      <CouponSummaryList
        coupons={displayedCoupons}
        emptyText="No offers found for this filter combination."
        clearHref={basePath}
      />
    </SitePage>
  );
}
