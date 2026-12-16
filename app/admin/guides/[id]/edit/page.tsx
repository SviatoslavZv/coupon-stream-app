import Link from "next/link";
import { notFound } from "next/navigation";
import { getGuideForEdit } from "@/lib/admin-guides";
import { updateGuide } from "@/lib/actions/guides";
import GuideForm from "@/components/admin/GuideForm";
import GuideItemsEditor from "@/components/admin/GuideItemsEditor";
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
      <GuideForm action={updateGuide} initialValues={guide} />
      <GuideItemsEditor
        guideId={guide.id}
        guide={{ intro: guide.intro, metaDescription: guide.metaDescription }}
      />
    </AdminPage>
  );
}
