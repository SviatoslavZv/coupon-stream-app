// lib/guide-photos.ts

// The product photos of a guide for its generated images: the Open Graph image
// and the Pinterest pins. Items are numbered as visitors see them (1 = first):
// items hidden by the stock check are already left out of the guide.

import "server-only";
import { guideItemImageUrl } from "@/lib/guides";
import { loadOgPhoto } from "@/lib/og-photo";
import {
  loadChosenPhotos,
  loadFirstPhotos,
  SHARE_PHOTO_MAX_TRIES,
  type PhotoCandidate,
  type PhotoPick,
} from "@/lib/pick-photos";
import type { Guide } from "@/types";

function photoCandidates(guide: Guide): PhotoCandidate[] {
  return guide.items.map((item, index) => ({
    position: index + 1,
    url: guideItemImageUrl(item),
  }));
}

/**
 * Up to `count` photos of the guide. With `chosen` item numbers, exactly those
 * (numbers past the end of the guide are skipped); without, the first that load.
 */
export function loadGuidePhotos(
  guide: Guide,
  count: number,
  chosen: readonly number[] | null = null,
): Promise<PhotoPick> {
  const candidates = photoCandidates(guide);

  if (chosen) {
    const picked = chosen
      .map((position) => candidates[position - 1])
      .filter(
        (candidate): candidate is PhotoCandidate => candidate !== undefined,
      )
      .slice(0, count);
    return loadChosenPhotos(picked, loadOgPhoto);
  }

  return loadFirstPhotos(candidates, loadOgPhoto, count, SHARE_PHOTO_MAX_TRIES);
}
