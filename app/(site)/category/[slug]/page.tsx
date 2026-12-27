import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CATEGORIES } from "@/lib/constants/taxonomy";
import { extractFilterOptions, getCouponsByCategory } from "@/lib/coupons";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import ShowcaseStructuredData from "@/components/seo/ShowcaseStructuredData";
import { buildPageMetadata, notFoundMetadata } from "@/lib/metadata";
import SitePage from "@/components/layout/SitePage";
import CategoryListing from "@/components/coupons/CategoryListing";
import CategoryListingView, {
  type CategoryListingProps,
} from "@/components/coupons/CategoryListingView";
import { buildPageSnippet, snippetMonths } from "@/lib/page-snippet";

/**
 * Every category page is built ahead and served from the CDN. Filters
 * (?brand=…) live in the address and narrow the list in the browser
 * (CategoryListing), so a filtered visit runs no function and no query.
 * Filtered addresses stay out of search through robots.txt (app/robots.ts).
 */
export function generateStaticParams(): { slug: string }[] {
  return CATEGORIES.map(({ slug }) => ({ slug }));
}

function findCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug.toLowerCase());
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const category = findCategory((await params).slug);

  if (!category) {
    return notFoundMetadata("Category Not Found");
  }

  const showcase = await getCouponsByCategory(category.slug);
  const { title, description } = buildPageSnippet({
    name: category.label,
    coupons: showcase.coupons,
    namesStores: true,
    totals: {
      offers: showcase.offerCount,
      storeNames: showcase.stores.map((store) => store.name),
    },
    ...snippetMonths(),
  });

  return buildPageMetadata({
    title,
    description,
    path: `/category/${category.slug}`,
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const category = findCategory((await params).slug);

  if (!category) {
    notFound();
  }

  const { coupons, stores, offerCount } = await getCouponsByCategory(
    category.slug,
  );
  const basePath = `/category/${category.slug}`;
  const listing: CategoryListingProps = {
    title: `${category.label} Deals`,
    categoryLabel: category.label,
    basePath,
    coupons,
    stores,
    offerCount,
    options: extractFilterOptions(coupons),
  };

  return (
    <SitePage width="wide">
      <ShowcaseStructuredData
        name={`${category.label} Promo Codes & Deals`}
        description={`The best promo codes and deals on ${category.label.toLowerCase()} from ${stores.length} stores.`}
        path={basePath}
        coupons={coupons}
      />

      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/categories" },
          { label: category.label },
        ]}
      />

      {/* The static page shows the unfiltered showcase; the browser then applies the address filters */}
      <Suspense fallback={<CategoryListingView {...listing} filters={{}} />}>
        <CategoryListing {...listing} />
      </Suspense>
    </SitePage>
  );
}
