import Link from "next/link";
import Image from "next/image";
import { SHOWCASE_LIMITS, type ShowcaseStore } from "@/lib/showcase";
import { isFaviconUrl } from "@/lib/utils";

/**
 * "Top stores in Shoes": the stores with the most offers on this page, as
 * logos that lead to their store pages. Shoppers often come for a store, not
 * a coupon (Rakuten, CouponCabin show the same row), and the links tie the
 * category to the store pages for search engines.
 */
export default function TopStores({
  title,
  stores,
}: {
  title: string;
  stores: readonly ShowcaseStore[];
}) {
  const top = stores.slice(0, SHOWCASE_LIMITS.topStores);
  if (top.length === 0) return null;

  return (
    <section aria-labelledby="top-stores-heading" className="mt-8">
      <h2
        id="top-stores-heading"
        className="font-display text-lg font-bold text-ink"
      >
        {title}
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {top.map((store) => (
          <li key={store.slug}>
            <Link
              href={`/store/${store.slug}`}
              className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium text-ink transition hover:border-coupon hover:shadow-sm"
            >
              {store.logoUrl ? (
                <Image
                  src={store.logoUrl}
                  alt=""
                  width={20}
                  height={20}
                  unoptimized={isFaviconUrl(store.logoUrl)}
                  className="h-5 w-5 object-contain"
                />
              ) : null}
              <span>{store.name}</span>
              <span className="font-mono text-xs text-ink/60">
                {store.offerCount}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
