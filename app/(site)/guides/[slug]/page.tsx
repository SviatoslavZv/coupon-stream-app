import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getPublishedGuide,
  getPublishedGuides,
  pickRelatedGuides,
} from "@/lib/guides";
import { buildPageMetadata, notFoundMetadata } from "@/lib/metadata";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import GuideItemCard from "@/components/guides/GuideItemCard";
import RelatedGuides from "@/components/guides/RelatedGuides";
import GuideStructuredData from "@/components/seo/GuideStructuredData";
import FaqStructuredData from "@/components/seo/FaqStructuredData";
import FaqSection from "@/components/ui/FaqSection";
import PlainText from "@/components/ui/PlainText";
import { truncateAtWord, formatLongDate } from "@/lib/utils";
import { META_DESCRIPTION_MAX } from "@/lib/constants/guides";
import PageTitle from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";

// No guide pages are built ahead: each is built on its first visit, then cached
// like the other public pages. Next.js caches the pages of a [slug] route only
// when this list exists, so an empty one means "every guide, on demand".
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

export async function generateMetadata(
  props: PageProps<"/guides/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const guide = await getPublishedGuide(slug);

  if (!guide) {
    return notFoundMetadata("Guide Not Found");
  }

  return buildPageMetadata({
    title: guide.title,
    description:
      guide.metaDescription ??
      truncateAtWord(guide.intro, META_DESCRIPTION_MAX - 5),
    path: `/guides/${guide.slug}`,
  });
}

export default async function GuidePage(props: PageProps<"/guides/[slug]">) {
  const { slug } = await props.params;
  const [guide, allGuides] = await Promise.all([
    getPublishedGuide(slug),
    getPublishedGuides(),
  ]);

  if (!guide) {
    notFound();
  }

  const relatedGuides = pickRelatedGuides(allGuides, guide);

  const paragraphs = guide.intro
    .split(/\r?\n\s*\r?\n/)
    .filter((p) => p.trim() !== "");

  return (
    <SitePage width="column">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Guides", href: "/guides" },
          { label: guide.title },
        ]}
      />

      <GuideStructuredData guide={guide} />

      <p className="mb-4 rounded-xl bg-paper px-4 py-2 text-xs text-ink/70">
        We may earn a commission when you buy through links on this page. This
        does not change the price you pay.
      </p>

      <header className="mb-8">
        <PageTitle>{guide.title}</PageTitle>
        <p className="mt-2 text-xs text-ink/60">
          Updated{" "}
          <time dateTime={guide.updatedAt}>
            {formatLongDate(guide.updatedAt)}
          </time>
        </p>
        <div className="mt-4 flex flex-col gap-3 text-base leading-relaxed text-ink/80">
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </header>

      <section className="flex flex-col gap-4">
        {guide.items.map((item, index) => (
          <GuideItemCard
            key={item.id}
            item={item}
            index={index}
            guideSlug={guide.slug}
          />
        ))}
      </section>

      {/* Our own text under the picks: shown only when written, old guides stay as they were */}
      {guide.howToChoose && (
        <section
          aria-labelledby="how-to-choose-heading"
          className="mt-12 rounded-2xl border border-line bg-white p-6 sm:p-8"
        >
          <h2
            id="how-to-choose-heading"
            className="mb-4 font-display text-2xl font-bold text-ink"
          >
            How to choose
          </h2>
          <PlainText text={guide.howToChoose} />
        </section>
      )}

      {guide.faq.length > 0 && (
        <>
          <FaqStructuredData items={guide.faq} />
          <FaqSection items={guide.faq} />
        </>
      )}

      <RelatedGuides guides={relatedGuides} />
    </SitePage>
  );
}
