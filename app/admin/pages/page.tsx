import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPageTexts } from "@/lib/admin-page-texts";
import { PAGE_TEXT_SPECS } from "@/lib/page-texts";
import { ADMIN_ROUTES } from "@/lib/constants/admin";
import { countWords, formatShortDate } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminTableFrame from "@/components/admin/AdminTableFrame";
import AdminPage from "@/components/admin/AdminPage";
import { actionClass } from "@/components/ui/button-styles";

export const metadata: Metadata = {
  title: "Pages",
};

/** The editorial texts of About, Contact, How we verify and the category pages */
export default async function AdminPagesPage() {
  await requireAdmin();
  const texts = await getAllPageTexts();

  return (
    <AdminPage width="list">
      <AdminPageHeader title="Pages" count={PAGE_TEXT_SPECS.length} />

      <AdminTableFrame>
        <table>
          <thead>
            <tr>
              <th>Page</th>
              <th>Group</th>
              <th>Text</th>
              <th>FAQ</th>
              <th>Updated</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {PAGE_TEXT_SPECS.map((spec) => {
              const text = texts.get(spec.key);
              const words = countWords(
                `${text?.intro ?? ""} ${text?.body ?? ""}`,
              );
              return (
                <tr key={spec.key}>
                  <td className="font-medium text-ink">
                    {spec.label}
                    <span className="ml-2 font-mono text-xs text-ink/50">
                      {spec.path}
                    </span>
                  </td>
                  <td className="text-ink/60">{spec.group}</td>
                  <td className={words > 0 ? "text-ink/70" : "text-coupon"}>
                    {words > 0 ? `${words} words` : "Empty"}
                  </td>
                  <td className="font-mono text-ink/60">
                    {spec.faqMax > 0 ? (text?.faq.length ?? 0) : "—"}
                  </td>
                  <td className="text-ink/60">
                    {text ? formatShortDate(text.updatedAt) : "—"}
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={spec.path}
                        target="_blank"
                        className={actionClass("check")}
                      >
                        View ↗
                      </Link>
                      <Link
                        href={ADMIN_ROUTES.pageEdit(spec.key)}
                        className={actionClass("edit")}
                      >
                        Edit
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </AdminTableFrame>
    </AdminPage>
  );
}
