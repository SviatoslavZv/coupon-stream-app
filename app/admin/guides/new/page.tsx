import { createGuide } from "@/lib/actions/guides";
import GuideForm from "@/components/admin/GuideForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";

export default function NewGuidePage() {
  return (
    <AdminPage width="editor">
      <AdminPageHeader title="Add Guide" />
      <GuideForm action={createGuide} />
    </AdminPage>
  );
}
