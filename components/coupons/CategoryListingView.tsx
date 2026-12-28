import FilterRow from "@/components/coupons/FilterRow";
import AffiliateNotice from "@/components/layout/AffiliateNotice";
import ListingHeader from "@/components/coupons/ListingHeader";
import StoreShowcaseList from "@/components/coupons/StoreShowcaseList";
import TopStores from "@/components/coupons/TopStores";
import {
  filterCategoryCoupons,
  type CategoryFilters,
} from "@/lib/coupon-filters";
import { buildFilterHref } from "@/lib/filter-url";
import { bestPerStore, type ShowcaseStore } from "@/lib/showcase";
import { pluralize } from "@/lib/utils";
import type { CategoryCoupon, FilterOption } from "@/lib/coupons";

export interface CategoryListingProps {
  title: string;
  /** "Shoes": for "Top stores in Shoes" */
  categoryLabel: string;
  basePath: string;
  /** The showcase offers (lib/showcase.ts): filters narrow them in the browser */
  coupons: CategoryCoupon[];
  /** Every store of the category, most offers first */
  stores: ShowcaseStore[];
  /** All live offers of the category */
  offerCount: number;
  /** The category's own intro (/admin/pages), under the title; null when not written */
  intro: string | null;
  options: {
    subcategories: FilterOption[];
    genders: FilterOption[];
    brands: FilterOption[];
  };
}

/**
 * The header, top stores, filter buttons and store showcase of a category
 * page for given filters. Rendered on the server without filters (the static
 * page), and in the browser with the filters from the address (CategoryListing).
 * Filters come first, then the best offer of each store is picked, so "Nike"
 * shows each store's best Nike offer.
 */
export default function CategoryListingView({
  title,
  categoryLabel,
  basePath,
  coupons,
  stores,
  offerCount,
  intro,
  options,
  filters,
}: CategoryListingProps & { filters: CategoryFilters }) {
  const hasActiveFilters = Boolean(
    filters.subcategory || filters.gender || filters.brand,
  );
  const cards = bestPerStore(
    hasActiveFilters ? filterCategoryCoupons(coupons, filters) : coupons,
  );
  const offerCounts = new Map(stores.map((s) => [s.slug, s.offerCount]));
  const filterHref = (key: keyof CategoryFilters, value: string) =>
    buildFilterHref(basePath, { ...filters }, key, value);

  return (
    <>
      <ListingHeader
        title={title}
        lead={
          hasActiveFilters
            ? `${pluralize(cards.length, "store")} with matching offers`
            : `${pluralize(offerCount, "offer")} at ${pluralize(stores.length, "store")}`
        }
        clearHref={hasActiveFilters ? basePath : null}
        clearLabel="Clear all filters"
      />

      {intro && (
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink/80">
          {intro}
        </p>
      )}

      <AffiliateNotice className="mt-4" />

      <TopStores title={`Top stores in ${categoryLabel}`} stores={stores} />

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

      <StoreShowcaseList
        coupons={cards}
        offerCounts={offerCounts}
        emptyText="No offers found for this filter combination."
        clearHref={basePath}
      />
    </>
  );
}
