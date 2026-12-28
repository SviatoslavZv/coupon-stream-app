import FilterRow from "@/components/coupons/FilterRow";
import AffiliateNotice from "@/components/layout/AffiliateNotice";
import ListingHeader from "@/components/coupons/ListingHeader";
import StoreShowcaseList from "@/components/coupons/StoreShowcaseList";
import TopStores from "@/components/coupons/TopStores";
import { BRAND_FILTER_KEY, filterBrandCoupons } from "@/lib/coupon-filters";
import { buildFilterHref } from "@/lib/filter-url";
import { bestPerStore, type ShowcaseStore } from "@/lib/showcase";
import { pluralize } from "@/lib/utils";
import type { BrandCoupon, FilterOption } from "@/lib/coupons";

export interface BrandListingProps {
  title: string;
  /** "Nike": for "Stores with Nike deals" */
  brandLabel: string;
  basePath: string;
  /** The showcase offers (lib/showcase.ts): the category filter narrows them in the browser */
  coupons: BrandCoupon[];
  /** Every store with an offer on the brand, most offers first */
  stores: ShowcaseStore[];
  /** All live offers on the brand */
  offerCount: number;
  categoryOptions: FilterOption[];
}

/**
 * The header, top stores, category filter and store showcase of a brand page
 * for a given filter. Rendered on the server without a filter (the static
 * page), and in the browser with the filter from the address (BrandListing).
 */
export default function BrandListingView({
  title,
  brandLabel,
  basePath,
  coupons,
  stores,
  offerCount,
  categoryOptions,
  category,
}: BrandListingProps & { category: string | undefined }) {
  const cards = bestPerStore(filterBrandCoupons(coupons, category));
  const offerCounts = new Map(stores.map((s) => [s.slug, s.offerCount]));

  return (
    <>
      <ListingHeader
        title={title}
        lead={
          category
            ? `${pluralize(cards.length, "store")} with matching offers`
            : `${pluralize(offerCount, "offer")} at ${pluralize(stores.length, "store")}`
        }
        clearHref={category ? basePath : null}
        clearLabel="Clear filter"
      />

      <AffiliateNotice className="mt-4" />

      <TopStores title={`Stores with ${brandLabel} deals`} stores={stores} />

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

      <StoreShowcaseList
        coupons={cards}
        offerCounts={offerCounts}
        emptyText="No offers found for this category."
        clearHref={basePath}
      />
    </>
  );
}
