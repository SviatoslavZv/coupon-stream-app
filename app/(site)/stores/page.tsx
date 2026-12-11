import type { Metadata } from "next";
import StoreGrid from "@/components/store/StoreGrid";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import { getStores } from "@/lib/stores";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";

export const metadata: Metadata = {
  title: "All Stores & Promo Codes",
  description:
    "Browse our complete directory of stores with hand-picked promo codes, discount coupons and sales.",
  alternates: {
    canonical: "/stores",
  },
};

export default async function StoresPage() {
  const stores = await getStores();

  return (
    <SitePage width="grid">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Stores" }]}
      />

      <PageTitle>All Stores</PageTitle>
      <PageLead>Browse every store with active promo codes and deals.</PageLead>

      <StoreGrid stores={stores} />
    </SitePage>
  );
}
