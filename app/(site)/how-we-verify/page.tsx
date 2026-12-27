import type { Metadata } from "next";
import EditorialPage from "@/components/layout/EditorialPage";
import { getPageText, hasOwnText } from "@/lib/page-text-data";
import { buildPageMetadata } from "@/lib/metadata";
import { describeFromIntro } from "@/lib/page-description";
import { SITE_NAME } from "@/lib/constants/site";

const KEY = "how-we-verify";
const PATH = "/how-we-verify";
const TITLE = "How We Find & Verify Coupons";

export async function generateMetadata(): Promise<Metadata> {
  const text = await getPageText(KEY);
  return buildPageMetadata({
    title: TITLE,
    description: describeFromIntro(
      text?.intro,
      `Where ${SITE_NAME} offers come from, what “Verified” means and how expired deals are handled.`,
    ),
    path: PATH,
    // Until the text is written, the page exists for visitors but stays out of search
    noindex: !hasOwnText(text),
  });
}

export default async function HowWeVerifyPage() {
  return <EditorialPage title={TITLE} text={await getPageText(KEY)} />;
}
