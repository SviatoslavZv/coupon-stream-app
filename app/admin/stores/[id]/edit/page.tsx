import { notFound } from "next/navigation";
import { getStoreById } from "@/lib/admin-stores";
import { updateStore } from "@/lib/actions/stores";
import StoreForm from "@/components/admin/StoreForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";

export default async function EditStorePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const store = await getStoreById(id);

  if (!store) {
    notFound();
  }

  return (
    <AdminPage width="form">
      <AdminPageHeader title="Edit Store" />

      <StoreForm
        action={updateStore}
        initialValues={{
          id: store.id,
          slug: store.slug,
          name: store.name,
          logoUrl: store.logoUrl,
          websiteUrl: store.websiteUrl,
          affiliateLink: store.affiliateLink,
          bannerUrl: store.bannerUrl,
          bannerLink: store.bannerLink,
          bannerWidth: store.bannerWidth,
          bannerHeight: store.bannerHeight,
          about: store.about,
          faq: store.faq,
        }}
      />
    </AdminPage>
  );
}
