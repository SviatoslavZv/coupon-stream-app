"use server";

// The admin's "Check photos" on the Pins page: which product photos of a guide
// our server can load for a collage pin, and which stores refuse it.
// Run only on request: each check downloads up to 8 photos.

import { requireAdmin } from "@/lib/auth";
import { getPublishedGuide } from "@/lib/guides";
import { loadGuidePhotos } from "@/lib/guide-photos";
import { PIN_PHOTO_COUNT } from "@/lib/pins";
import type { GuideItem, PinPhotoCheck } from "@/types";

function storeName(item: GuideItem | undefined): string {
  if (!item) return "—";
  return item.source === "shop_link"
    ? item.link.store.name
    : item.coupon.store.name;
}

export async function checkPinPhotos(
  _prevState: PinPhotoCheck | null,
  formData: FormData,
): Promise<PinPhotoCheck> {
  await requireAdmin();

  const slug = formData.get("slug");
  if (typeof slug !== "string" || slug === "") {
    return { error: "No guide given." };
  }

  const guide = await getPublishedGuide(slug);
  if (!guide) {
    return { error: "The guide is not published." };
  }

  const wanted = PIN_PHOTO_COUNT.collage;
  const pick = await loadGuidePhotos(guide, wanted);

  return {
    loaded: pick.photos.length,
    wanted,
    loadedItems: pick.photos.map((photo) => photo.position),
    failed: pick.failed.map((position) => ({
      position,
      store: storeName(guide.items[position - 1]),
    })),
  };
}
