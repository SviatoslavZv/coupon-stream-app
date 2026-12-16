import type { Metadata } from "next";
import Link from "next/link";
import { getGuidesForAdmin } from "@/lib/admin-guides";
import { deleteGuide } from "@/lib/actions/guides";
import { ADMIN_ROUTES } from "@/lib/constants/admin";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminTableFrame from "@/components/admin/AdminTableFrame";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  buttonClass,
  actionClass,
  pillClass,
} from "@/components/ui/button-styles";
import AdminPage from "@/components/admin/AdminPage";

export const metadata: Metadata = {
  title: "Guides",
};

export default async function AdminGuidesPage() {
  const guides = await getGuidesForAdmin();

  return (
    <AdminPage width="list">
      <AdminPageHeader title="Guides" count={guides.length}>
        <Link href={ADMIN_ROUTES.guideNew} className={buttonClass("primary")}>
          + Add Guide
        </Link>
      </AdminPageHeader>

      <AdminTableFrame>
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Items</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {guides.map((guide) => (
              <tr key={guide.id}>
                <td className="font-medium text-ink">{guide.title}</td>
                <td className="font-mono text-ink/60">{guide.itemCount}</td>
                <td>
                  <span
                    className={pillClass(guide.isPublished ? "green" : "gray")}
                  >
                    {guide.isPublished ? "Published" : "Draft"}
                  </span>
                </td>
                <td>
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={ADMIN_ROUTES.guideEdit(guide.id)}
                      className={actionClass("edit")}
                    >
                      Edit
                    </Link>
                    <form action={deleteGuide}>
                      <input type="hidden" name="id" value={guide.id} />
                      <ConfirmSubmitButton
                        message="Delete this guide? Its links and coupons stay, only the guide is removed."
                        className={actionClass("danger")}
                      >
                        Delete
                      </ConfirmSubmitButton>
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
