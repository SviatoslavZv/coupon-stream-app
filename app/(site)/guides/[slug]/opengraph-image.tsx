import { ImageResponse } from "next/og";
import { getPublishedGuide, guideItemImageUrl } from "@/lib/guides";
import { loadOgPhoto } from "@/lib/og-photo";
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

  // The first item that has a photo; a guide without photos gets the text layout
  const photoUrl = guide?.items.map(guideItemImageUrl).find(Boolean);
  const [photo, fonts] = await Promise.all([
    loadOgPhoto(photoUrl),
    loadOgFonts(),
  ]);

  return new ImageResponse(
    <GuideShareImage
      title={guide?.title ?? "Shopping guide"}
      itemCount={guide?.items.length ?? 0}
      photo={photo}
    />,
    { ...size, fonts },
  );
}
