import type { Metadata } from "next";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import { getCategoriesWithCoupons } from "@/lib/coupons";
import Link from "next/link";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = {
  title: "All Coupon Categories",
  description:
    "Explore promo codes and discounts by category. Find hand-picked deals on fashion, shoes, accessories, and more.",
  alternates: {
    canonical: "/categories",
  },
};

export default async function CategoriesPage() {
  const categories = await getCategoriesWithCoupons();

  return (
    <SitePage width="grid">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Categories" }]}
      />

      <PageTitle>All Categories</PageTitle>
      <PageLead>
        Browse hand-picked promo codes and deals by product category.
      </PageLead>

      {/* Responsive grid: 2 columns on phones, 3 on tablets and desktop */}
      <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {categories.map((category) => (
          <div key={category.slug} className="animate-fade-in-up">
            <Link
              href={`/category/${category.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-line bg-white p-3.5 sm:p-5 transition-all hover:border-coupon hover:shadow-md active:scale-[0.98]"
            >
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-ink transition group-hover:text-coupon">
                  {category.label}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-ink/80">
                  {pluralize(category.count, "active deal", "active deals")}
                </p>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </SitePage>
  );
}
