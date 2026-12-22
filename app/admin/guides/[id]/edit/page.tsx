import Link from "next/link";
import { notFound } from "next/navigation";
import { getGuideForEdit } from "@/lib/admin-guides";
import { updateGuide } from "@/lib/actions/guides";
import GuideForm from "@/components/admin/GuideForm";
import GuideItemsEditor from "@/components/admin/GuideItemsEditor";
import { GuideEditorProvider } from "@/components/admin/GuideEditorContext";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPage from "@/components/admin/AdminPage";
import { actionClass } from "@/components/ui/button-styles";

export default async function EditGuidePage(
  props: PageProps<"/admin/guides/[id]/edit">,
) {
  const { id } = await props.params;
  const guide = await getGuideForEdit(id);

  if (!guide) {
    notFound();
  }

  return (
    <AdminPage width="editor">
      <AdminPageHeader title="Edit Guide">
        {guide.isPublished && (
          <Link
            href={`/guides/${guide.slug}`}
            target="_blank"
            className={actionClass("check")}
          >
            View on site ↗
          </Link>
        )}
      </AdminPageHeader>
      {/* Shared by the form and the item rows: unsaved comments, moves in progress */}
      <GuideEditorProvider>
        <GuideForm action={updateGuide} initialValues={guide} />
        <GuideItemsEditor
          guideId={guide.id}
          guide={{
            intro: guide.intro,
            metaDescription: guide.metaDescription,
            howToChoose: guide.howToChoose,
            faqCount: guide.faq.length,
          }}
        />
      </GuideEditorProvider>
    </AdminPage>
  );
}
