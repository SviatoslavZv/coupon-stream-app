import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { findPageTextSpec } from "@/lib/page-texts";
import { getPageText } from "@/lib/page-text-data";
import { savePageText } from "@/lib/actions/page-texts";
import AdminPage from "@/components/admin/AdminPage";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import PageTextForm from "@/components/admin/PageTextForm";

export const metadata: Metadata = {
  title: "Edit Page Text",
};

/** /admin/pages/edit?key=about: the key may hold a slash (category/shoes), so it travels in the query */
export default async function EditPageTextPage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string | string[] }>;
}) {
  await requireAdmin();

  const { key } = await searchParams;
  const spec = typeof key === "string" ? findPageTextSpec(key) : undefined;
  if (!spec) {
    notFound();
  }

  const text = await getPageText(spec.key);

  return (
    <AdminPage width="form">
      <AdminPageHeader title={`Text: ${spec.label}`} />
      <PageTextForm
        action={savePageText}
        spec={spec}
        initialValues={{
          intro: text?.intro ?? null,
          body: text?.body ?? null,
          faq: text?.faq ?? [],
        }}
      />
    </AdminPage>
  );
}
