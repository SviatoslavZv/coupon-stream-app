import type { Metadata } from "next";
import Link from "next/link";
import { getShopLinksForAdmin } from "@/lib/shop-links";
import { getStoreOptions } from "@/lib/admin-stores";
import { activeFilterParams, filterAdminShopLinks } from "@/lib/admin-filters";
import {
  LINK_STATUS_FILTERS,
  LINK_STATUS_LABELS,
  parseAdminLinkFilters,
} from "@/lib/schemas/admin-filters";
import { SHOP_LINK_KIND_LABELS } from "@/lib/constants/shop-links";
import {
  ADMIN_ROUTES,
  RETURN_TO_PARAM,
  withQuery,
} from "@/lib/constants/admin";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminFilterBar from "@/components/admin/AdminFilterBar";
import AdminTableFrame from "@/components/admin/AdminTableFrame";
import DeleteShopLinkButton from "@/components/admin/DeleteShopLinkButton";
import {
  buttonClass,
  actionClass,
  pillClass,
} from "@/components/ui/button-styles";
import CheckLinkAnchor from "@/components/admin/CheckLinkAnchor";
import AdminPage from "@/components/admin/AdminPage";

export const metadata: Metadata = {
  title: "Links",
};

const STATUS_OPTIONS = LINK_STATUS_FILTERS.map((value) => ({
  value,
  label: LINK_STATUS_LABELS[value],
}));

export default async function AdminShopLinksPage(
  props: PageProps<"/admin/shop-links">,
) {
  const filters = parseAdminLinkFilters(await props.searchParams);
  const [allLinks, storeOptions] = await Promise.all([
    getShopLinksForAdmin(),
    getStoreOptions(),
  ]);
  const shopLinks = filterAdminShopLinks(allLinks, filters);

  // Edit links remember this filtered list, so a save brings you back to it
  const backParams = activeFilterParams(filters);
  const backTo = withQuery(ADMIN_ROUTES.shopLinks, backParams);
  const editHref = (id: string) =>
    Object.keys(backParams).length > 0
      ? withQuery(ADMIN_ROUTES.shopLinkEdit(id), { [RETURN_TO_PARAM]: backTo })
      : ADMIN_ROUTES.shopLinkEdit(id);

  return (
    <AdminPage width="list">
      <AdminPageHeader title="Links" count={allLinks.length}>
        <Link
          href={ADMIN_ROUTES.storeProductNew}
          className={buttonClass("primary")}
        >
          + Add from store
        </Link>
        <Link href={ADMIN_ROUTES.shopLinkNew} className={buttonClass("dark")}>
          + Add Link
        </Link>
      </AdminPageHeader>

      <AdminFilterBar
        action={ADMIN_ROUTES.shopLinks}
        query={filters.q}
        queryPlaceholder="Title, brand or ASIN…"
        stores={storeOptions}
        store={filters.store}
        select={{
          name: "status",
          label: "Status",
          value: filters.status,
          options: STATUS_OPTIONS,
        }}
        shown={shopLinks.length}
        total={allLinks.length}
      />

      <AdminTableFrame>
        <table>
          <thead>
            <tr>
              <th>Store</th>
              <th>Title</th>
              <th>Type</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shopLinks.map((link) => (
              <tr key={link.id}>
                <td className="font-medium text-ink">{link.storeName}</td>
                <td className="text-ink/80">{link.title}</td>
                <td className="text-ink/60">
                  {SHOP_LINK_KIND_LABELS[link.kind]}
                </td>
                <td>
                  <span className={pillClass(link.isActive ? "green" : "gray")}>
                    {link.isActive ? "Active" : "Hidden"}
                  </span>
                </td>
                <td>
                  <div className="flex items-center justify-end gap-2">
                    {link.checkLink && (
                      <CheckLinkAnchor link={link.checkLink} compact />
                    )}
                    <Link
                      href={editHref(link.id)}
                      className={actionClass("edit")}
                    >
                      Edit
                    </Link>
                    <DeleteShopLinkButton id={link.id} />
                  </div>
                </td>
              </tr>
            ))}
            {shopLinks.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8! text-center text-ink/60">
                  No links match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </AdminTableFrame>
    </AdminPage>
  );
}
