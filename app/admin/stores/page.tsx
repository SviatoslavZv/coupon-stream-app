import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getStores } from "@/lib/stores";
import { deleteStore } from "@/lib/actions/stores";
import { ADMIN_ROUTES } from "@/lib/constants/admin";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminTableFrame from "@/components/admin/AdminTableFrame";
import DeleteStoreButton from "@/components/admin/DeleteStoreButton";
import { buttonClass, actionClass } from "@/components/ui/button-styles";
import AdminPage from "@/components/admin/AdminPage";

export const metadata: Metadata = {
  title: "Stores",
};

export default async function AdminStoresPage() {
  await requireAdmin();

  const stores = [...(await getStores())].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return (
    <AdminPage width="list">
      <AdminPageHeader title="Stores" count={stores.length}>
        <Link href={ADMIN_ROUTES.storeNew} className={buttonClass("dark")}>
          + Add Store
        </Link>
      </AdminPageHeader>

      <AdminTableFrame>
        <table>
          <thead>
            <tr>
              <th>Store</th>
              <th>Offers</th>
              <th>Best Offer</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {stores.map((store) => (
              <tr key={store.slug}>
                <td className="font-medium text-ink">{store.name}</td>
                <td className="font-mono text-ink/60">{store.offerCount}</td>
                <td className="uppercase text-coupon">{store.bestOffer}</td>
                <td>
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={ADMIN_ROUTES.storeEdit(store.id)}
                      className={actionClass("edit")}
                    >
                      Edit
                    </Link>
                    <form action={deleteStore}>
                      <input type="hidden" name="id" value={store.id} />
                      <DeleteStoreButton />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </AdminTableFrame>
    </AdminPage>
  );
}
