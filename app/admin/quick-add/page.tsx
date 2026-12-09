import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { quickAddHref, resolveQuickAdd } from "@/lib/quick-add";
import {
  STORE_PRODUCT_PREFILL_PARAMS as PARAMS,
  parseStoreProductPrefill,
} from "@/lib/schemas/store-products";
import { getDeepLinkStores } from "@/lib/stores";
import {
  PRODUCT_COUPON_CURRENCY,
  discountPercent,
  formatUsd,
  isUsdSale,
} from "@/lib/product-coupon";
import { ADMIN_ROUTES, withQuery } from "@/lib/constants/admin";
import { FORM_ERROR_CLASS } from "@/components/admin/form-styles";

export const metadata: Metadata = {
  title: "Quick add",
};

const PRIMARY_BUTTON_CLASS =
  "rounded-full bg-coupon-dark px-4 py-2 text-sm font-bold text-white transition hover:bg-coupon";
const SECONDARY_BUTTON_CLASS =
  "rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:border-coupon";

/**
 * The bookmarklet opens this page: ?url=<page you are on>&title=…&image=…&price=…&was=…
 * A product on sale (in USD) gets a choice: a sale coupon or a link for the catalog and guides.
 * Anything else goes straight to the right form. Nothing is saved here.
 */
export default async function QuickAddPage(
  props: PageProps<"/admin/quick-add">,
) {
  await requireAdmin();

  const prefill = parseStoreProductPrefill(await props.searchParams);
  const { url, title, image, brand, price, was, currency } = prefill;
  const target = resolveQuickAdd(url ?? "", await getDeepLinkStores());

  if (target.kind === "error") {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="mb-4 font-display text-2xl font-black text-ink">
          Quick add
        </h1>
        <p className={FORM_ERROR_CLASS}>{target.message}</p>
        {url && <p className="mt-3 break-all text-xs text-ink/60">{url}</p>}
        <div className="mt-6 flex gap-3">
          <Link href={ADMIN_ROUTES.storeNew} className={PRIMARY_BUTTON_CLASS}>
            + Add Store
          </Link>
          <Link
            href={ADMIN_ROUTES.dashboard}
            className={SECONDARY_BUTTON_CLASS}
          >
            Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const linkHref = quickAddHref(target, { title, image });
  const product = { title: title ?? "", brand, price, was, currency };
  const pricesInOtherCurrency =
    price !== undefined &&
    currency !== undefined &&
    currency !== PRODUCT_COUPON_CURRENCY;

  // Amazon, or a store page without a discount: nothing to choose, open the form right away
  if (
    target.kind !== "store" ||
    (!isUsdSale(product) && !pricesInOtherCurrency)
  ) {
    redirect(linkHref);
  }

  const couponHref = withQuery(ADMIN_ROUTES.couponNew, {
    [PARAMS.store]: target.store.id,
    [PARAMS.url]: target.productUrl,
    [PARAMS.title]: title ?? "",
    [PARAMS.image]: image ?? "",
    [PARAMS.brand]: brand ?? "",
    [PARAMS.price]: String(price ?? ""),
    [PARAMS.was]: String(was ?? ""),
    [PARAMS.currency]: currency ?? "",
  });

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="mb-4 font-display text-2xl font-black text-ink">
        Quick add
      </h1>

      <div className="flex gap-4 rounded-2xl border border-line bg-white p-4">
        {image && (
          // A store's own picture from any host: next/image would need every host listed in the config
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt=""
            className="h-28 w-24 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0 text-sm">
          <p className="text-xs font-semibold uppercase text-ink/50">
            {target.store.name}
          </p>
          <p className="mt-1 font-semibold text-ink">{title}</p>
          {isUsdSale(product) && (
            <p className="mt-2 text-ink">
              <span className="font-bold text-coupon-dark">
                {formatUsd(product.price)}
              </span>{" "}
              <span className="text-ink/50 line-through">
                {formatUsd(product.was)}
              </span>{" "}
              · {discountPercent(product.price, product.was)}% off
            </p>
          )}
        </div>
      </div>

      {pricesInOtherCurrency ? (
        <p className={`mt-4 ${FORM_ERROR_CLASS}`}>
          The page shows prices in {currency}, so they can&apos;t go into a
          coupon. Switch the store to USD (the country or currency selector on
          its site) and click the bookmark again.
        </p>
      ) : (
        <p className="mt-4 text-xs text-ink/60">
          Prices come from the store&apos;s product data. Before saving a
          coupon, check that the page shows the same old price.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {isUsdSale(product) && (
          <Link href={couponHref} className={PRIMARY_BUTTON_CLASS}>
            Sale coupon →
          </Link>
        )}
        <Link href={linkHref} className={SECONDARY_BUTTON_CLASS}>
          Link for catalog and guides →
        </Link>
      </div>
    </div>
  );
}
