import Link from "next/link";
import type { GuideItem } from "@/types";
import { formatShortDate } from "@/lib/utils";
import { guideItemImageUrl } from "@/lib/guides";
import { linkClickPath } from "@/lib/click-target";
import GuideItemImage from "@/components/guides/GuideItemImage";
import ShopLinkButton from "@/components/guides/ShopLinkButton";
import { buttonClass } from "@/components/ui/button-styles";

const ACTION_LABEL = {
  product: "View product",
  section: "Shop now",
} as const;

export default function GuideItemCard({
  item,
  index,
  guideSlug,
}: {
  item: GuideItem;
  index: number;
  /** Labels the click in network reports (guide-<slug>), as /api/go adds it */
  guideSlug: string;
}) {
  const store =
    item.source === "shop_link" ? item.link.store : item.coupon.store;
  const storeName = store.name;
  const title =
    item.source === "shop_link" ? item.link.title : item.coupon.title;
  const imageUrl = guideItemImageUrl(item);

  return (
    <article
      id={`item-${item.id}`}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:p-5"
    >
      <GuideItemImage
        imageUrl={imageUrl}
        title={title}
        storeName={storeName}
        storeLogoUrl={store.logoUrl}
      />

      <div className="flex flex-1 flex-col gap-2">
        <p className="font-mono text-xs uppercase tracking-wide text-ink/70">
          {index + 1}. {storeName}
          {item.source === "coupon" && (
            <span className="ml-2 text-coupon-dark">
              {item.coupon.discountLabel}
            </span>
          )}
        </p>

        <h2 className="font-display text-lg font-bold leading-snug text-ink">
          {title}
        </h2>

        {item.source === "shop_link" && item.link.coupon && (
          <p className="flex w-fit flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-lg bg-coupon/10 px-3 py-1.5 text-sm">
            <span className="font-bold text-coupon-dark">
              Extra {item.link.coupon.percent}% off with coupon
            </span>
            <span className="text-ink/70">
              Apply it on the {storeName} product page · checked{" "}
              {formatShortDate(item.link.coupon.checkedAt)}
            </span>
          </p>
        )}

        <p className="text-sm leading-relaxed text-ink/80">{item.comment}</p>

        <div className="mt-1">
          {item.source === "shop_link" ? (
            <ShopLinkButton
              href={linkClickPath(store.slug, item.link.id, guideSlug)}
              label={`${ACTION_LABEL[item.link.kind]} at ${storeName}`}
              linkId={item.link.id}
              storeName={storeName}
              productTitle={title}
            />
          ) : (
            <Link
              href={`/store/${item.coupon.store.slug}#coupon-${item.coupon.id}`}
              className={buttonClass("primary", "lg")}
            >
              {item.coupon.type === "code" ? "Get code" : "Get deal"}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
