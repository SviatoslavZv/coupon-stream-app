import FilterRow from "@/components/coupons/FilterRow";
import ListingHeader from "@/components/coupons/ListingHeader";
import CouponSummaryList from "@/components/coupons/CouponSummaryList";
import { BRAND_FILTER_KEY, filterBrandCoupons } from "@/lib/coupon-filters";
import { buildFilterHref } from "@/lib/filter-url";
import { storesPhrase } from "@/lib/page-snippet";
import { pluralize } from "@/lib/utils";
import type { BrandCoupon, FilterOption } from "@/lib/coupons";

export interface BrandListingProps {
  title: string;
  basePath: string;
  /** Every live coupon of the brand: the category filter narrows it in the browser */
  coupons: BrandCoupon[];
  categoryOptions: FilterOption[];
}

/**
 * The header, category filter and list of a brand page for a given filter.
 * Rendered on the server without a filter (the static page), and in the
 * browser with the filter from the address (BrandListing).
 */
export default function BrandListingView({
  title,
  basePath,
  coupons,
  categoryOptions,
  category,
}: BrandListingProps & { category: string | undefined }) {
  const shown = filterBrandCoupons(coupons, category);

  return (
    <>
      <ListingHeader
        title={title}
        lead={`${pluralize(shown.length, "offer")} ${storesPhrase(
          shown.map((coupon) => coupon.storeName),
          false,
        )}`.trim()}
        clearHref={category ? basePath : null}
        clearLabel="Clear filter"
      />

      <div className="mt-6">
        <FilterRow
          label="Category"
          options={categoryOptions}
          active={category}
          hrefFor={(value) =>
            buildFilterHref(
              basePath,
              { [BRAND_FILTER_KEY]: category },
              BRAND_FILTER_KEY,
              value,
            )
          }
        />
      </div>

      <CouponSummaryList
        coupons={shown}
        emptyText="No offers found for this category."
        clearHref={basePath}
      />
    </>
  );
}
