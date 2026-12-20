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
// Image routes don't take the page layout's setting: the same hour, written here
export const revalidate = 3600;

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
