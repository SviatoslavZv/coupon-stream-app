import type { Metadata } from "next";
import Link from "next/link";
import StoreGrid from "@/components/store/StoreGrid";
import { getTopStores } from "@/lib/stores";
import { buttonClass } from "@/components/ui/button-styles";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";

export const metadata: Metadata = {
  title: "CouponCreek — Hand-Picked Promo Codes & Deals for Fashion Stores",
  description:
    "Discover hand-picked promo codes, sales and shopping guides for your favorite fashion, shoe and apparel stores on CouponCreek.",
  alternates: {
    canonical: "/",
  },
};

export default async function Home() {
  const stores = await getTopStores(9);

  return (
    <SitePage width="grid">
      <PageTitle>Top Stores</PageTitle>
      <PageLead>
        Hand-picked promo codes and deals from top fashion stores.
      </PageLead>

      <StoreGrid stores={stores} />

      <div className="mt-6 text-center">
        <Link
          href="/stores"
          className={buttonClass("primary", "lg", "active:scale-95")}
        >
          View All Stores
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </SitePage>
  );
}
