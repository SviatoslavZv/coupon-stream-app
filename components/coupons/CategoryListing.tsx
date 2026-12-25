"use client";

import { useSearchParams } from "next/navigation";
import CategoryListingView, {
  type CategoryListingProps,
} from "@/components/coupons/CategoryListingView";
import { readCategoryFilters } from "@/lib/coupon-filters";

/**
 * The category listing with the filters from the address. The page itself is
 * static (served from the CDN): a filter click changes only the address, and
 * the list is narrowed here, in the browser, without a server request.
 */
export default function CategoryListing(props: CategoryListingProps) {
  const filters = readCategoryFilters(useSearchParams());
  return <CategoryListingView {...props} filters={filters} />;
}
