"use client";

import { useSearchParams } from "next/navigation";
import BrandListingView, {
  type BrandListingProps,
} from "@/components/coupons/BrandListingView";
import { readBrandFilter } from "@/lib/coupon-filters";

/**
 * The brand listing with the category filter from the address. The page is
 * static; a filter click narrows the list here, without a server request.
 */
export default function BrandListing(props: BrandListingProps) {
  return (
    <BrandListingView
      {...props}
      category={readBrandFilter(useSearchParams())}
    />
  );
}
