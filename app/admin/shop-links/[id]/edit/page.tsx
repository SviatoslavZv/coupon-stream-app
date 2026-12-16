import { notFound } from "next/navigation";
import { getShopLinkById } from "@/lib/shop-links";
import { getStoreOptions } from "@/lib/admin-stores";
import { getBrands } from "@/lib/brands";
import { updateShopLink } from "@/lib/actions/shop-links";
import {
  ADMIN_ROUTES,
  RETURN_TO_PARAM,
  safeAdminReturnTo,
} from "@/lib/constants/admin";
import ShopLinkForm from "@/components/admin/ShopLinkForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CheckLinkAnchor from "@/components/admin/CheckLinkAnchor";
import AdminPage from "@/components/admin/AdminPage";

export default async function EditShopLinkPage(
  props: PageProps<"/admin/shop-links/[id]/edit">,
) {
  const { id } = await props.params;

  const returnTo = safeAdminReturnTo(
    (await props.searchParams)[RETURN_TO_PARAM],
    ADMIN_ROUTES.shopLinks,
  );

  const [shopLink, storeOptions, brands] = await Promise.all([
    getShopLinkById(id),
    getStoreOptions(),
    getBrands(),
  ]);

  if (!shopLink) {
    notFound();
  }

  return (
    <AdminPage width="form">
      <AdminPageHeader title="Edit Shop Link">
        {shopLink.checkLink && <CheckLinkAnchor link={shopLink.checkLink} />}
      </AdminPageHeader>
      <ShopLinkForm
        action={updateShopLink}
        brands={brands}
        storeOptions={storeOptions}
        initialValues={shopLink}
        hiddenFields={{ [RETURN_TO_PARAM]: returnTo }}
      />
    </AdminPage>
  );
}
