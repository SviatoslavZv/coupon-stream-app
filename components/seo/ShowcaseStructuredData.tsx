import { SITE_URL } from "@/lib/constants/site";
import { safeJsonLd } from "@/lib/json-ld";
import { bestPerStore } from "@/lib/showcase";

/**
 * A category or brand page as a CollectionPage whose ItemList is its stores,
 * in the order the page shows them, each linking to its store page: the hub
 * structure search engines expect on a category page (the breadcrumbs carry
 * their own BreadcrumbList). Offers are described on the store pages, where
 * the coupons are.
 */
export default function ShowcaseStructuredData({
  name,
  description,
  path,
  coupons,
}: {
  /** "Shoes Promo Codes & Deals" */
  name: string;
  description: string;
  /** "/category/shoes" */
  path: string;
  /** The showcase offers, best first: one store per item */
  coupons: readonly {
    title: string;
    storeName: string;
    storeSlug: string;
  }[];
}) {
  const stores = bestPerStore(coupons);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: `${SITE_URL}${path}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: stores.length,
      itemListElement: stores.map((coupon, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${coupon.storeName}: ${coupon.title}`,
        url: `${SITE_URL}/store/${coupon.storeSlug}`,
      })),
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
    />
  );
}
