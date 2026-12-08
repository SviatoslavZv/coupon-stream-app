import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { CATEGORIES } from "@/lib/constants/taxonomy";
import { getCouponsByCategory, extractFilterOptions } from "@/lib/coupons";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import CategoryStructuredData from "@/components/seo/CategoryStructuredData";
import { buildPageMetadata, notFoundMetadata } from "@/lib/metadata";
import FilterButton from "@/components/ui/FilterButton";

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

function buildFilterUrl(
  categorySlug: string,
  currentFilters: Record<string, string | undefined>,
  key: string,
  value: string,
) {
  const params = new URLSearchParams();

  for (const [k, v] of Object.entries(currentFilters)) {
    if (v && k !== key) params.set(k, v);
  }

  // Toggle: clicking an already selected filter again clears it
  if (currentFilters[key] !== value) {
    params.set(key, value);
  }

  const queryString = params.toString();
  return `/category/${categorySlug}${queryString ? `?${queryString}` : ""}`;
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10  animate-fade-in-up">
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

      <div className="flex items-baseline justify-between">
        <div>
          <h1 className="font-display text-3xl font-black text-ink">
            {category.label} Deals
          </h1>
          <p className="mt-2 text-ink/70">
            {displayedCoupons.length}{" "}
            {displayedCoupons.length === 1 ? "offer" : "offers"} found
          </p>
        </div>

        {/* The reset button appears only when a filter is active */}
        {hasActiveFilters && (
          <Link
            href={`/category/${slug}`}
            className="text-xs font-semibold text-coupon-dark hover:underline transition"
          >
            ✕ Clear all filters
          </Link>
        )}
      </div>

      {/* Filter bar */}
      <div className="mt-6 flex flex-col gap-3">
        {filterOptions.subcategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase text-ink/80">
              Subcategory
            </span>
            {filterOptions.subcategories.map(({ value, count }) => (
              <FilterButton
                key={value}
                href={buildFilterUrl(slug, filters, "subcategory", value)}
                active={filters.subcategory === value}
              >
                {value} ({count})
              </FilterButton>
            ))}
          </div>
        )}

        {filterOptions.genders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase text-ink/80">
              Gender
            </span>
            {filterOptions.genders.map(({ value, count }) => (
              <FilterButton
                key={value}
                href={buildFilterUrl(slug, filters, "gender", value)}
                active={filters.gender === value}
              >
                {value} ({count})
              </FilterButton>
            ))}
          </div>
        )}

        {filterOptions.brands.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase text-ink/80">
              Brand
            </span>
            {filterOptions.brands.map(({ value, count }) => (
              <FilterButton
                key={value}
                href={buildFilterUrl(slug, filters, "brand", value)}
                active={filters.brand === value}
              >
                {value} ({count})
              </FilterButton>
            ))}
          </div>
        )}
      </div>

      {/* Coupon cards */}
      <div className="mt-8 flex flex-col gap-3">
        {displayedCoupons.length > 0 ? (
          displayedCoupons.map((coupon) => (
            <div
              key={coupon.id}
              className="flex items-center justify-between rounded-2xl border border-line bg-white p-4 transition hover:shadow-md"
            >
              <div className="flex-1">
                <span className="font-mono text-xs uppercase tracking-wide text-ink/80">
                  {coupon.storeName}
                  {coupon.brandSlug && (
                    <>
                      {" · "}
                      <Link
                        href={`/brand/${coupon.brandSlug}`}
                        className="text-coupon-dark hover:underline"
                      >
                        {coupon.brand}
                      </Link>
                    </>
                  )}
                </span>
                <Link
                  href={`/store/${coupon.storeSlug}`}
                  className="block hover:underline"
                >
                  <h2 className="font-medium text-ink hover:text-coupon-dark">
                    {coupon.title}
                  </h2>
                </Link>
              </div>
              <span className="font-display text-lg font-black uppercase text-coupon-dark">
                {coupon.discountLabel}
              </span>
            </div>
          ))
        ) : (
          <div className="text-ink/80">
            <p>No offers found for this filter combination.</p>
            <Link
              href={`/category/${slug}`}
              className="mt-2 inline-block text-coupon-dark hover:underline"
            >
              Clear filters
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
