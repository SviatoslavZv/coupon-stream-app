import { ImageResponse } from "next/og";
import { getPublishedGuide } from "@/lib/guides";
import { loadGuidePhotos } from "@/lib/guide-photos";
import GuideShareImage from "@/components/seo/GuideShareImage";
import { loadOgFonts } from "@/lib/og-fonts";

export const alt = "Shopping guide — CouponCreek";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";
// A day: the picture shows no dates, and any admin save redraws it at once (revalidateSite).
// Drawing a PNG is the heaviest thing the site does, so it should happen rarely.
export const revalidate = 86400;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = await getPublishedGuide(slug);

  // The first photo that loads: stores that refuse our server (Cloudflare) are
  // skipped. A guide without any photo that loads gets the text layout.
  const [pick, fonts] = await Promise.all([
    guide ? loadGuidePhotos(guide, 1) : null,
    loadOgFonts(),
  ]);
  const photo = pick?.photos[0]?.src ?? null;

  return new ImageResponse(
    <GuideShareImage
      title={guide?.title ?? "Shopping guide"}
      itemCount={guide?.items.length ?? 0}
      photo={photo}
    />,
    { ...size, fonts },
  );
}
