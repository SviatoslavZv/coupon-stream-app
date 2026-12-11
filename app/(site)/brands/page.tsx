import type { Metadata } from "next";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import { getBrandsWithCoupons } from "@/lib/coupons";
import Link from "next/link";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = {
  title: "All Brands & Promo Codes",
  description:
    "Browse top fashion and lifestyle brands with active promo codes, exclusive discounts, and hand-picked coupon deals.",
  alternates: {
    canonical: "/brands",
  },
};

export default async function BrandsPage() {
  const brands = await getBrandsWithCoupons();

  return (
    <SitePage width="grid">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Brands" }]}
      />

      <PageTitle>All Brands</PageTitle>
      <PageLead>
        Discover hand-picked promo codes and sales for leading fashion brands.
      </PageLead>

      {/* Brand grid: 2 columns on phones */}
      <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {brands.map((brand) => (
          <div key={brand.slug} className="animate-fade-in-up">
            <Link
              href={`/brand/${brand.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-line bg-white p-3.5 sm:p-5 transition-all hover:border-coupon hover:shadow-md active:scale-[0.98]"
            >
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-ink transition group-hover:text-coupon">
                  {brand.label}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-ink/80">
                  {pluralize(brand.count, "active offer", "active offers")}
                </p>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </SitePage>
  );
}
