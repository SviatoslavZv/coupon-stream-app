import { createStore } from "@/lib/actions/stores";
import StoreForm from "@/components/admin/StoreForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";

export default function NewStorePage() {
  return (
    <AdminPage width="form">
      <AdminPageHeader title="Add Store" />

      <StoreForm action={createStore} />
    </AdminPage>
  );
}
