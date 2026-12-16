// lib/og-photo.ts

// A product photo for a generated share image (ImageResponse). The image
// renderer would fetch a URL itself, but one slow, missing or unreadable photo
// would then fail the whole image; here a bad photo just means "no photo".

import "server-only";
import { isHttpsUrl } from "@/lib/utils";

/** The formats the image renderer can draw (it has no AVIF). */
const DRAWABLE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

/** A share image must not wait long on a store's server. */
const FETCH_TIMEOUT_MS = 4000;

/** Larger files are not product photos and would slow the image down. */
const MAX_PHOTO_BYTES = 5_000_000;

/** The bare type of a Content-Type header, if the renderer can draw it. */
export function drawableImageType(contentType: string | null): string | null {
  const type = contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
  return DRAWABLE_TYPES.find((drawable) => drawable === type) ?? null;
}

/** The photo as a data: URL for <img src>, or null when it can't be used. */
export async function loadOgPhoto(
  url: string | null | undefined,
): Promise<string | null> {
  if (!isHttpsUrl(url)) return null;

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const type = drawableImageType(response.headers.get("content-type"));
    if (!response.ok || !type) return null;

    const bytes = await response.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) {
      return null;
    }
    return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    // Timeout, network error or a blocked address: the image goes without a photo
    return null;
  }
}
