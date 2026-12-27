import type { ReactNode } from "react";
import SitePage from "@/components/layout/SitePage";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";
import PlainText from "@/components/ui/PlainText";
import FaqSection from "@/components/ui/FaqSection";
import FaqStructuredData from "@/components/seo/FaqStructuredData";
import type { PageText } from "@/lib/page-text-data";

/**
 * A page made of editorial text written in the admin (/admin/pages): title,
 * intro, the page's own blocks (children), the main text and, when written,
 * a FAQ with its markup. Used by About, Contact and How we verify.
 */
export default function EditorialPage({
  title,
  text,
  children,
}: {
  title: string;
  text: PageText | null;
  /** Blocks the page always shows, between the intro and the main text */
  children?: ReactNode;
}) {
  return (
    <SitePage width="text">
      <PageTitle>{title}</PageTitle>
      {text?.intro && <PageLead>{text.intro}</PageLead>}

      {children && <div className="mt-8">{children}</div>}

      {text?.body && (
        <div className="mt-8">
          <PlainText text={text.body} />
        </div>
      )}

      {text && text.faq.length > 0 && (
        <>
          <FaqSection items={text.faq} />
          <FaqStructuredData items={text.faq} />
        </>
      )}
    </SitePage>
  );
}
