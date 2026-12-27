import type { Metadata } from "next";
import Link from "next/link";
import EditorialPage from "@/components/layout/EditorialPage";
import JsonLd from "@/components/seo/JsonLd";
import { getPageText, hasOwnText } from "@/lib/page-text-data";
import { buildPageMetadata } from "@/lib/metadata";
import { describeFromIntro } from "@/lib/page-description";
import { organizationJsonLd } from "@/lib/organization";
import { SITE_NAME, SITE_URL, SOCIAL_PROFILES } from "@/lib/constants/site";

const KEY = "about";
const PATH = "/about";
const TITLE = `About ${SITE_NAME}`;

export async function generateMetadata(): Promise<Metadata> {
  const text = await getPageText(KEY);
  return buildPageMetadata({
    title: TITLE,
    description: describeFromIntro(
      text?.intro,
      `Who runs ${SITE_NAME}, how we pick fashion deals and how the site is funded.`,
    ),
    path: PATH,
    // Until the text is written, the page exists for visitors but stays out of search
    noindex: !hasOwnText(text),
  });
}

export default async function AboutPage() {
  const text = await getPageText(KEY);

  return (
    <EditorialPage title={TITLE} text={text}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          url: `${SITE_URL}${PATH}`,
          name: TITLE,
          mainEntity: organizationJsonLd(),
        }}
      />
      <p className="text-sm text-ink/80">
        Read{" "}
        <Link href="/how-we-verify" className="text-coupon-dark underline">
          how we find and verify coupons
        </Link>{" "}
        or{" "}
        <Link href="/contact" className="text-coupon-dark underline">
          get in touch
        </Link>
        .
        {SOCIAL_PROFILES.length > 0 && (
          <>
            {" "}
            Follow us on{" "}
            {SOCIAL_PROFILES.map((profile, index) => (
              <span key={profile.url}>
                {index > 0 && ", "}
                <a
                  href={profile.url}
                  rel="me noopener"
                  target="_blank"
                  className="text-coupon-dark underline"
                >
                  {profile.name}
                </a>
              </span>
            ))}
            .
          </>
        )}
      </p>
    </EditorialPage>
  );
}
