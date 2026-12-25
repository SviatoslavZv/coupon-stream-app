import FilterRow from "@/components/coupons/FilterRow";
import ListingHeader from "@/components/coupons/ListingHeader";
import CouponSummaryList from "@/components/coupons/CouponSummaryList";
import {
  filterCategoryCoupons,
  type CategoryFilters,
} from "@/lib/coupon-filters";
import { buildFilterHref } from "@/lib/filter-url";
import { pluralize } from "@/lib/utils";
import type { CategoryCoupon, FilterOption } from "@/lib/coupons";

export interface CategoryListingProps {
  title: string;
  basePath: string;
  /** Every live coupon of the category: filters narrow it in the browser */
  coupons: CategoryCoupon[];
  options: {
    subcategories: FilterOption[];
    genders: FilterOption[];
    brands: FilterOption[];
  };
}

/**
 * The header, filter buttons and list of a category page for given filters.
 * Rendered on the server without filters (the static page), and in the
 * browser with the filters from the address (CategoryListing).
 */
export default function CategoryListingView({
  title,
  basePath,
  coupons,
  options,
  filters,
}: CategoryListingProps & { filters: CategoryFilters }) {
  const hasActiveFilters = Boolean(
    filters.subcategory || filters.gender || filters.brand,
  );
  const shown = hasActiveFilters
    ? filterCategoryCoupons(coupons, filters)
    : coupons;
  const filterHref = (key: keyof CategoryFilters, value: string) =>
    buildFilterHref(basePath, { ...filters }, key, value);

  return (
    <>
      <ListingHeader
        title={title}
        lead={`${pluralize(shown.length, "offer")} found`}
        clearHref={hasActiveFilters ? basePath : null}
        clearLabel="Clear all filters"
      />

      <div className="mt-6 flex flex-col gap-3">
        <FilterRow
          label="Subcategory"
          options={options.subcategories}
          active={filters.subcategory}
          hrefFor={(value) => filterHref("subcategory", value)}
        />
        <FilterRow
          label="Gender"
          options={options.genders}
          active={filters.gender}
          hrefFor={(value) => filterHref("gender", value)}
        />
        <FilterRow
          label="Brand"
          options={options.brands}
          active={filters.brand}
          hrefFor={(value) => filterHref("brand", value)}
        />
      </div>

      <CouponSummaryList
        coupons={shown}
        emptyText="No offers found for this filter combination."
        clearHref={basePath}
      />
    </>
  );
}
