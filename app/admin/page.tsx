import Link from "next/link";
import { getStores } from "@/lib/stores";
import { getAllCouponsForAdmin } from "@/lib/admin-coupons";
import { getShopLinksForAdmin } from "@/lib/shop-links";
import { getGuidesForAdmin } from "@/lib/admin-guides";
import { buildDashboardSummary } from "@/lib/admin-dashboard";
import { getClickSummaryForAdmin } from "@/lib/admin-clicks";
import { CLICK_SUMMARY_DAYS } from "@/lib/click-summary";
import {
  ADMIN_ROUTES,
  EXPIRING_SOON_DAYS,
  withQuery,
} from "@/lib/constants/admin";
import { SHOP_LINK_CHECK_STATUS_LABELS } from "@/lib/constants/shop-links";
import { formatShortDate } from "@/lib/utils";
import AttentionList, {
  type AttentionRow,
} from "@/components/admin/AttentionList";
import QuickAddForm from "@/components/admin/QuickAddForm";
import BookmarkletCard from "@/components/admin/BookmarkletCard";
import IndexNowCard from "@/components/admin/IndexNowCard";
import ClickLogCard from "@/components/admin/ClickLogCard";
import { buttonClass } from "@/components/ui/button-styles";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";

const QUICK_ACTIONS = [
  { label: "Amazon Import", href: ADMIN_ROUTES.amazonImport },
  { label: "+ Add from store", href: ADMIN_ROUTES.storeProductNew },
  { label: "+ Coupon", href: ADMIN_ROUTES.couponNew },
  { label: "+ Guide", href: ADMIN_ROUTES.guideNew },
] as const;

export default async function AdminDashboard() {
  // Each admin data function checks the admin rights itself; getStores is public data
  const [stores, coupons, links, guides, clicks] = await Promise.all([
    getStores(),
    getAllCouponsForAdmin(),
    getShopLinksForAdmin(),
    getGuidesForAdmin(),
    getClickSummaryForAdmin(CLICK_SUMMARY_DAYS),
  ]);
  const { counts, expiringCoupons, problemLinks, draftGuides } =
    buildDashboardSummary({
      stores,
      coupons,
      links,
      guides,
    });

  const stats = [
    { label: "Stores", value: counts.stores, href: ADMIN_ROUTES.stores },
    {
      label: "Active coupons",
      value: counts.activeCoupons,
      href: withQuery(ADMIN_ROUTES.coupons, { status: "active" }),
    },
    {
      label: "Scheduled coupons",
      value: counts.scheduledCoupons,
      href: withQuery(ADMIN_ROUTES.coupons, { status: "scheduled" }),
    },
    {
      label: "Expired coupons",
      value: counts.expiredCoupons,
      href: withQuery(ADMIN_ROUTES.coupons, { status: "expired" }),
    },
    {
      label: "Active links",
      value: counts.activeLinks,
      href: withQuery(ADMIN_ROUTES.shopLinks, { status: "active" }),
    },
    {
      label: "Published guides",
      value: counts.publishedGuides,
      href: ADMIN_ROUTES.guides,
    },
  ];

  const expiringRows: AttentionRow[] = expiringCoupons.map((coupon) => ({
    id: coupon.id,
    title: `${coupon.storeName}: ${coupon.title}`,
    detail: `ends ${formatShortDate(coupon.expiresAt)}`,
    href: ADMIN_ROUTES.couponEdit(coupon.id),
  }));
  const problemRows: AttentionRow[] = problemLinks.map((link) => ({
    id: link.id,
    title: `${link.storeName}: ${link.title}`,
    detail: link.checkStatus
      ? SHOP_LINK_CHECK_STATUS_LABELS[link.checkStatus]
      : "",
    href: ADMIN_ROUTES.shopLinkEdit(link.id),
  }));
  const draftRows: AttentionRow[] = draftGuides.map((guide) => ({
    id: guide.id,
    title: guide.title,
    detail: `${guide.itemCount} items`,
    href: ADMIN_ROUTES.guideEdit(guide.id),
  }));

  return (
    <AdminPage width="wide">
      <AdminPageHeader title="Dashboard" />

      <div className="mb-8 flex flex-col gap-3">
        <QuickAddForm />
        <BookmarkletCard />
        <IndexNowCard />
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-line bg-white px-4 py-3 transition hover:border-coupon"
          >
            <span className="block font-display text-2xl font-black text-ink">
              {stat.value}
            </span>
            <span className="text-xs text-ink/60">{stat.label}</span>
          </Link>
        ))}
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className={buttonClass("outline")}
          >
            {action.label}
          </Link>
        ))}
      </div>

      <div className="mb-8">
        <ClickLogCard summary={clicks} days={CLICK_SUMMARY_DAYS} />
      </div>

      <h2 className="mb-3 font-display text-xl font-black text-ink">
        Needs attention
      </h2>
      <div className="grid gap-4 lg:grid-cols-3">
        <AttentionList
          title="Coupons ending soon"
          hint={`last day within ${EXPIRING_SOON_DAYS} days`}
          rows={expiringRows}
          emptyText="Nothing ends in the next days."
          moreHref={withQuery(ADMIN_ROUTES.coupons, { status: "active" })}
        />
        <AttentionList
          title="Links with problems"
          hint="from the nightly check"
          rows={problemRows}
          emptyText="All checked links are fine."
          moreHref={ADMIN_ROUTES.shopLinks}
        />
        <AttentionList
          title="Draft guides"
          hint="not visible on the site"
          rows={draftRows}
          emptyText="No drafts waiting."
          moreHref={ADMIN_ROUTES.guides}
        />
      </div>
    </AdminPage>
  );
}
