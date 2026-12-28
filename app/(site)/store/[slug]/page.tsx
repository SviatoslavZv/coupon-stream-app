import { notFound } from "next/navigation";
import AffiliateNotice from "@/components/layout/AffiliateNotice";
import Image from "next/image";
import type { Metadata } from "next";
import { getStoreWithCoupons } from "@/lib/coupons";
import StoreBannerButton from "@/components/store/StoreBannerButton";
import CouponItem from "@/components/store/CouponItem";
import ShareButton from "@/components/ui/ShareButton";
import StoreStructuredData from "@/components/store/StoreStructuredData";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import FaqSection from "@/components/ui/FaqSection";
import FaqStructuredData from "@/components/seo/FaqStructuredData";
import PlainText from "@/components/ui/PlainText";
import ShowMore from "@/components/ui/ShowMore";
import { FIRST_COUPONS_SHOWN } from "@/lib/store-coupons";
import { getStoreFaq } from "@/lib/constants/faq";
import { buildPageMetadata, notFoundMetadata } from "@/lib/metadata";
import { formatShortDate, isFaviconUrl, pluralize } from "@/lib/utils";
import {
  buildPageSnippet,
  couponsHeading,
  hasPromoCode,
  snippetMonths,
} from "@/lib/page-snippet";
import { buttonClass } from "@/components/ui/button-styles";
import SitePage from "@/components/layout/SitePage";
import StoreGrid from "@/components/store/StoreGrid";
import { getSimilarStores } from "@/lib/stores";

// No store pages are built ahead: each is built on its first visit, then cached
// like the other public pages. Next.js caches the pages of a [slug] route only
// when this list exists, so an empty one means "every store, on demand".
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getStoreWithCoupons(slug);

  if (!result) {
    return notFoundMetadata("Store Not Found");
  }

  const { store, active } = result;
  const { title, description } = buildPageSnippet({
    name: store.name,
    coupons: active,
    namesStores: false,
    ...snippetMonths(),
  });

  return buildPageMetadata({
    title,
    description,
    path: `/store/${slug}`,
  });
}

export default async function StorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const result = await getStoreWithCoupons(slug);

  if (!result) {
    notFound();
  }

  // Split by the loader: live ones best first, then the latest expired (lib/store-coupons.ts)
  const {
    store,
    active: activeCoupons,
    expired: expiredCoupons,
    updatedAt,
  } = result;
  // The best ones first, the rest one click away (still in the HTML)
  const firstCoupons = activeCoupons.slice(0, FIRST_COUPONS_SHOWN);
  const moreCoupons = activeCoupons.slice(FIRST_COUPONS_SHOWN);
  // No live offers: point to similar stores that have some, never an empty page
  const similarStores =
    activeCoupons.length === 0 ? await getSimilarStores(slug) : [];

  // One answer to "is there a code?" for the heading, the FAQ and the page title
  const heading = couponsHeading(hasPromoCode(activeCoupons));
  const expiredHeading = couponsHeading(hasPromoCode(expiredCoupons));
  // Questions written for this store first, then the ones every store page has
  const faqItems = [
    ...store.faq,
    ...getStoreFaq(
      store.name,
      activeCoupons.length,
      hasPromoCode(activeCoupons),
    ),
  ];

  return (
    <SitePage width="column">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Stores", href: "/stores" },
          { label: store.name },
        ]}
      />

      <StoreStructuredData store={store} coupons={activeCoupons} />

      <FaqStructuredData items={faqItems} />

      {/* Store header */}
      <div className="mb-6 sm:mb-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-white border border-line/60 p-2 shadow-xs">
            <Image
              src={store.logoUrl}
              alt={`${store.name} logo`}
              width={48}
              height={48}
              loading="eager"
              unoptimized={isFaviconUrl(store.logoUrl)}
              className="h-10 w-10 object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-black text-ink">
              {store.name} {heading}
            </h1>
            <p className="text-xs sm:text-sm text-ink/70">
              {activeCoupons.length > 0
                ? `${pluralize(activeCoupons.length, "active offer", "active offers")} available`
                : "No active offers currently"}
              {/* The last real change to the offers, never a date that moves by itself */}
              {updatedAt && (
                <>
                  {" · "}
                  <time dateTime={updatedAt}>
                    Updated {formatShortDate(updatedAt)}
                  </time>
                </>
              )}
            </p>
          </div>
        </div>

        <ShareButton
          path={`/store/${slug}`}
          title={`${store.name} ${heading} — CouponCreek`}
          className={buttonClass(
            "outline",
            "sm",
            "shrink-0 sm:px-5 sm:py-2 sm:text-sm",
          )}
        />
      </div>

      {/* The disclosure sits above the banner and the coupons it is about */}
      <AffiliateNotice className="mb-4" />

      {/* Store banner: desktop only, optional. The link itself stays on the server */}
      {store.bannerUrl && store.bannerLink && (
        <StoreBannerButton
          storeSlug={store.slug}
          storeName={store.name}
          bannerUrl={store.bannerUrl}
          width={store.bannerWidth}
          height={store.bannerHeight}
        />
      )}

      {/* Coupon list */}
      <div className="flex flex-col gap-8">
        {/* 1. Active coupons */}
        <section className="flex flex-col gap-4">
          {activeCoupons.length > 0 ? (
            <>
              {firstCoupons.map((coupon) => (
                <CouponItem
                  key={coupon.id}
                  coupon={coupon}
                  storeSlug={slug}
                  isExpired={false}
                />
              ))}
              {moreCoupons.length > 0 && (
                <ShowMore count={moreCoupons.length} label="offers">
                  {moreCoupons.map((coupon) => (
                    <CouponItem
                      key={coupon.id}
                      coupon={coupon}
                      storeSlug={slug}
                      isExpired={false}
                    />
                  ))}
                </ShowMore>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-line bg-paper p-6 text-center text-sm text-ink/60">
              <p>No active coupons for {store.name} right now.</p>
              {expiredCoupons.length > 0 && (
                <p className="mt-1 text-xs">
                  Try the recently expired offers below, as some of them might
                  still work!
                </p>
              )}
            </div>
          )}
        </section>

        {similarStores.length > 0 && (
          <section aria-labelledby="similar-stores-heading" className="mt-2">
            <h2
              id="similar-stores-heading"
              className="font-display text-lg font-bold text-ink"
            >
              Stores Like {store.name} with Offers Now
            </h2>
            <StoreGrid stores={similarStores} />
          </section>
        )}

        {/* 2. Expired coupons archive (SEO and trust) */}
        {expiredCoupons.length > 0 && (
          <section className="mt-4 flex flex-col gap-4 border-t border-line/60 pt-6">
            <div>
              <h2 className="font-display text-lg font-bold text-ink/80">
                Recently Expired {store.name} {expiredHeading}
              </h2>
              <p className="mt-0.5 text-xs text-ink/70">
                These offers have ended, but store promotional periods sometimes
                get extended.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {expiredCoupons.map((coupon) => (
                <CouponItem
                  key={coupon.id}
                  coupon={coupon}
                  storeSlug={slug}
                  isExpired
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Our own words about the store: shown only when written */}
      {store.about && (
        <section
          aria-labelledby="about-store-heading"
          className="mt-10 rounded-2xl border border-line bg-white p-6 sm:mt-12 sm:p-8"
        >
          <h2
            id="about-store-heading"
            className="mb-4 font-display text-2xl font-bold text-ink"
          >
            About {store.name}
          </h2>
          <PlainText text={store.about} />
        </section>
      )}

      {/* FAQ section */}
      <div className="mt-10 sm:mt-12">
        <FaqSection
          // With questions about the store itself, "Coupons" in the title would be too narrow
          title={`Frequently Asked Questions about ${store.name}${store.faq.length > 0 ? "" : " Coupons"}`}
          items={faqItems}
        />
      </div>
    </SitePage>
  );
}
