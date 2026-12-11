// app/guides/page.tsx

import type { Metadata } from "next";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import GuideSummaryCard from "@/components/guides/GuideSummaryCard";
import { getPublishedGuides } from "@/lib/guides";
import { buildPageMetadata } from "@/lib/metadata";
import PageTitle, { PageLead } from "@/components/ui/PageTitle";
import SitePage from "@/components/layout/SitePage";

export const metadata: Metadata = buildPageMetadata({
  title: "Shopping Guides: Curated Deals by Season and Style",
  description:
    "Hand-picked guides to current sales, coupons and products from stores we work with, checked on each store's page and updated as new deals appear.",
  path: "/guides",
});

export default async function GuidesPage() {
  const guides = await getPublishedGuides();

  return (
    <SitePage width="column">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Guides" }]}
      />

      <PageTitle>Shopping Guides</PageTitle>
      <PageLead>
        Curated picks of current deals, sorted by occasion and style. Every
        offer is checked on the store&apos;s own page before it goes live.
      </PageLead>

      {guides.length === 0 ? (
        <p className="mt-8 text-sm text-ink/70">
          Our first guides are on the way. Check back soon.
        </p>
      ) : (
        <ul className="mt-6 sm:mt-8 flex flex-col gap-4">
          {guides.map((guide) => (
            <li key={guide.slug}>
              <GuideSummaryCard guide={guide} />
            </li>
          ))}
        </ul>
      )}
    </SitePage>
  );
}
