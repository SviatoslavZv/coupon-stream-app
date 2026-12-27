import type { Metadata } from "next";
import EditorialPage from "@/components/layout/EditorialPage";
import JsonLd from "@/components/seo/JsonLd";
import { getPageText } from "@/lib/page-text-data";
import { buildPageMetadata } from "@/lib/metadata";
import { describeFromIntro } from "@/lib/page-description";
import { organizationJsonLd } from "@/lib/organization";
import {
  CONTACT_EMAIL,
  PARTNERS_EMAIL,
  SITE_NAME,
  SITE_URL,
} from "@/lib/constants/site";

const KEY = "contact";
const PATH = "/contact";
const TITLE = `Contact ${SITE_NAME}`;

/** Who writes to which address: the page always shows both, written text or not */
const CHANNELS = [
  {
    title: "Shoppers",
    text: "Questions, a code that did not work, a deal we should add.",
    email: CONTACT_EMAIL,
  },
  {
    title: "Stores, brands & networks",
    text: "Partnerships, offer updates and corrections to a store page.",
    email: PARTNERS_EMAIL,
  },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const text = await getPageText(KEY);
  return buildPageMetadata({
    title: TITLE,
    description: describeFromIntro(
      text?.intro,
      `Write to ${SITE_NAME}: shoppers at ${CONTACT_EMAIL}, stores and affiliate networks at ${PARTNERS_EMAIL}.`,
    ),
    path: PATH,
  });
}

export default async function ContactPage() {
  const text = await getPageText(KEY);

  return (
    <EditorialPage title={TITLE} text={text}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          url: `${SITE_URL}${PATH}`,
          name: TITLE,
          mainEntity: organizationJsonLd(),
        }}
      />
      <ul className="grid gap-4 sm:grid-cols-2">
        {CHANNELS.map((channel) => (
          <li
            key={channel.email}
            className="rounded-2xl border border-line bg-white p-5"
          >
            <h2 className="font-display text-lg font-bold text-ink">
              {channel.title}
            </h2>
            <p className="mt-1 text-sm text-ink/70">{channel.text}</p>
            <a
              href={`mailto:${channel.email}`}
              className="mt-3 inline-block font-medium text-coupon-dark underline"
            >
              {channel.email}
            </a>
          </li>
        ))}
      </ul>
    </EditorialPage>
  );
}
