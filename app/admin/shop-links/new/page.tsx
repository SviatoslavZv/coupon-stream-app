import { getStoreOptions } from "@/lib/admin-stores";
import { getBrands } from "@/lib/brands";
import { createShopLink } from "@/lib/actions/shop-links";
import ShopLinkForm from "@/components/admin/ShopLinkForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";

export default async function NewShopLinkPage() {
  const [storeOptions, brands] = await Promise.all([
    getStoreOptions(),
    getBrands(),
  ]);

  return (
    <AdminPage width="form">
      <AdminPageHeader title="Add Shop Link" />
      <ShopLinkForm
        action={createShopLink}
        brands={brands}
        storeOptions={storeOptions}
      />
    </AdminPage>
  );
}
