import { SITE_URL } from "@/lib/constants/site";

import type { Store, Coupon } from "@/types";
import { safeJsonLd } from "@/lib/json-ld";
interface StoreStructuredDataProps {
  store: Pick<Store, "slug" | "name" | "logoUrl">;
  coupons: Coupon[];
}

export default function StoreStructuredData({
  store,
  coupons,
}: StoreStructuredDataProps) {
  const baseUrl = SITE_URL;
  const storeUrl = `${baseUrl}/store/${store.slug}`;

  // 1. List of offers (ItemList of Offer); codes are marked per offer with couponCode
  const couponsSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${store.name} Coupons & Deals`,
    description: `Current coupons and deals for ${store.name} on CouponCreek.`,
    url: storeUrl,
    numberOfItems: coupons.length,
    itemListElement: coupons.map((coupon, index) => {
      const offerData: Record<string, unknown> = {
        "@type": "Offer",
        position: index + 1,
        name: coupon.title,
        description: coupon.description || coupon.title,
        url: `${storeUrl}#coupon-${coupon.id}`,
      };

      if (coupon.code) {
        offerData.couponCode = coupon.code;
      }

      if (coupon.expiresAt) {
        try {
          offerData.validThrough = new Date(coupon.expiresAt).toISOString();
        } catch {
          // Ignore an invalid date
        }
      }

      return offerData;
    }),
  };

  // 2. Organization / brand (Organization)
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: store.name,
    url: storeUrl,
    logo: store.logoUrl || undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(couponsSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(organizationSchema) }}
      />
    </>
  );
}
