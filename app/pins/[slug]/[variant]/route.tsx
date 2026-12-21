// app/pins/[slug]/[variant]/route.tsx

// Pinterest pin images: /pins/<guide slug>/<collage|hero>.png?title=…&items=…
// The pins chat puts these addresses into Pinterest (bulk CSV now, an RSS feed
// later); Pinterest fetches each picture once and keeps its own copy.
// Not in the sitemap and not a page: just a picture, drawn on request and kept
// by the CDN (see PIN_CACHE_CONTROL), so each address is drawn about once a day.

import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import PinImage from "@/components/seo/PinImage";
import { getPublishedGuide } from "@/lib/guides";
import { loadGuidePhotos } from "@/lib/guide-photos";
import { loadOgFonts } from "@/lib/og-fonts";
import { pluralize } from "@/lib/utils";
import {
  guideStoreNames,
  parsePinVariant,
  PIN_CACHE_CONTROL,
  PIN_NOT_FOUND_CACHE_CONTROL,
  PIN_PHOTO_COUNT,
  PIN_SIZE,
  readPinQuery,
  requestedItems,
} from "@/lib/pins";

function notFound(): Response {
  return new Response("Pin not found", {
    status: 404,
    headers: { "Cache-Control": PIN_NOT_FOUND_CACHE_CONTROL },
  });
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/pins/[slug]/[variant]">,
) {
  const { slug, variant: segment } = await params;

  // The cheap checks first: a wrong variant costs no database request
  const variant = parsePinVariant(segment);
  if (!variant) return notFound();

  const guide = await getPublishedGuide(slug);
  if (!guide) return notFound();

  const query = readPinQuery(request.nextUrl.searchParams);

  // Photos and fonts at the same time: the fonts are read once per server anyway
  const [pick, fonts] = await Promise.all([
    loadGuidePhotos(
      guide,
      PIN_PHOTO_COUNT[variant],
      requestedItems(variant, query),
    ),
    loadOgFonts(),
  ]);

  return new ImageResponse(
    <PinImage
      variant={variant}
      title={query.title ?? guide.title}
      // Without ?sub= the pin says what is behind the click: a list, not one product
      sub={
        query.sub ??
        (guide.items.length > 0
          ? pluralize(guide.items.length, "hand-picked item")
          : undefined)
      }
      tag={query.tag}
      photos={pick.photos.map((photo) => photo.src)}
      stores={guideStoreNames(
        guide.items.map((item) =>
          item.source === "shop_link" ? item.link.store : item.coupon.store,
        ),
      )}
    />,
    {
      ...PIN_SIZE,
      fonts,
      headers: { "Cache-Control": PIN_CACHE_CONTROL },
    },
  );
}
