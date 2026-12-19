import { getGuideItemsForAdmin } from "@/lib/admin-guides";
import { getShopLinksForAdmin } from "@/lib/shop-links";
import { getAllCouponsForAdmin } from "@/lib/admin-coupons";
import { isCouponExpired } from "@/lib/utils";
import GuideItemRow from "@/components/admin/GuideItemRow";
import GuideChecklist from "@/components/admin/GuideChecklist";
import {
  buildGuideChecklist,
  type ChecklistGuide,
} from "@/lib/guide-checklist";
import BulkProductLinksForm from "@/components/admin/BulkProductLinksForm";
import AddGuideItemForm, {
  type GuideItemOption,
} from "@/components/admin/AddGuideItemForm";

export default async function GuideItemsEditor({
  guideId,
  guide,
}: {
  guideId: string;
  /** The saved intro and meta description, for the checklist */
  guide: ChecklistGuide;
}) {
  const [items, shopLinks, coupons] = await Promise.all([
    getGuideItemsForAdmin(guideId),
    getShopLinksForAdmin(),
    getAllCouponsForAdmin(),
  ]);

  const usedIds = new Set(items.map((item) => item.targetId));

  const options: GuideItemOption[] = [
    ...shopLinks
      .filter((link) => !usedIds.has(link.id))
      .map((link) => ({
        id: link.id,
        source: "shop_link" as const,
        storeName: link.storeName,
        title: link.title,
        // Amazon titles already start with the brand, so show it only when the title lacks it
        detail:
          link.brand &&
          !link.title.toLowerCase().includes(link.brand.toLowerCase())
            ? link.brand
            : null,
        isHidden: !link.isActive,
      })),
    ...coupons
      .filter(
        (coupon) =>
          !usedIds.has(coupon.id) && !isCouponExpired(coupon.expiresAt),
      )
      .map((coupon) => ({
        id: coupon.id,
        source: "coupon" as const,
        storeName: coupon.storeName,
        title: coupon.title,
        detail: coupon.discountLabel,
        isHidden: false,
      })),
  ].sort(
    (a, b) =>
      a.storeName.localeCompare(b.storeName) || a.title.localeCompare(b.title),
  );

  return (
    <section className="mt-12 border-t border-line pt-8">
      <h2 className="mb-4 font-display text-xl font-black text-ink">
        Items{" "}
        <span className="font-mono text-sm font-normal text-ink/50">
          ({items.length})
        </span>
      </h2>

      <GuideChecklist results={buildGuideChecklist(guide, items)} />

      {items.length > 0 ? (
        <ol className="mb-6 flex flex-col gap-3">
          {items.map((item, index) => (
            <GuideItemRow
              key={item.id}
              guideId={guideId}
              item={item}
              position={index + 1}
              count={items.length}
              isFirst={index === 0}
              isLast={index === items.length - 1}
            />
          ))}
        </ol>
      ) : (
        <p className="mb-6 text-sm text-ink/60">
          No items yet. Add the first one below.
        </p>
      )}

      <AddGuideItemForm guideId={guideId} options={options} />
      <BulkProductLinksForm guideId={guideId} count={items.length} />
    </section>
  );
}
