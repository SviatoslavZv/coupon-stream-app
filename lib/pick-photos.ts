// lib/pick-photos.ts

// Which product photos a generated image shows. Some stores refuse our server
// (Famous Footwear is behind Cloudflare and answers 403), so "the first items"
// is not enough: we take the first photos that actually load.
// The loader is passed in, so this works with loadOgPhoto and with tests alike.

/**
 * Without a chosen list, only the first items of a guide are tried for photos:
 * a guide whose first stores all refuse us must not make the image slow.
 */
export const SHARE_PHOTO_MAX_TRIES = 8;

/** A product photo to try: its number in the guide (1 = first) and its address */
export interface PhotoCandidate {
  position: number;
  url: string | null;
}

export interface LoadedPhoto {
  position: number;
  /** What the loader returned: for loadOgPhoto, a data: URL ready for <img> */
  src: string;
}

export interface PhotoPick {
  photos: LoadedPhoto[];
  /** Items tried without success (no address, refused, too slow): for the admin */
  failed: number[];
}

type PhotoLoader = (url: string | null) => Promise<string | null>;

/**
 * The photos of exactly these items, in this order. Items that fail are left out:
 * the layout then has fewer tiles, never an empty one.
 */
export async function loadChosenPhotos(
  candidates: readonly PhotoCandidate[],
  load: PhotoLoader,
): Promise<PhotoPick> {
  const results = await Promise.all(
    candidates.map((candidate) => load(candidate.url)),
  );
  return collect(candidates, results);
}

/**
 * The first `count` photos that load, trying at most `maxTries` items in order.
 * Items are tried in small waves, as many as are still missing (at least two):
 * when the first photos load, nothing more is fetched; when a store refuses,
 * the next items are tried without waiting for each one in turn.
 */
export async function loadFirstPhotos(
  candidates: readonly PhotoCandidate[],
  load: PhotoLoader,
  count: number,
  maxTries: number,
): Promise<PhotoPick> {
  // The first items only: an item without an address fails at once, with no request
  const queue = candidates.slice(0, maxTries);
  const pick: PhotoPick = { photos: [], failed: [] };

  let next = 0;
  while (pick.photos.length < count && next < queue.length) {
    const size = Math.max(count - pick.photos.length, 2);
    const wave = queue.slice(next, next + size);
    next += wave.length;

    const results = await Promise.all(wave.map((item) => load(item.url)));
    const part = collect(wave, results);
    pick.photos.push(...part.photos);
    pick.failed.push(...part.failed);
  }

  // A wave can bring more than needed: keep the earliest items
  pick.photos = pick.photos.slice(0, count);
  pick.failed.sort((a, b) => a - b);
  return pick;
}

function collect(
  candidates: readonly PhotoCandidate[],
  results: readonly (string | null)[],
): PhotoPick {
  const pick: PhotoPick = { photos: [], failed: [] };
  candidates.forEach((candidate, index) => {
    const src = results[index];
    if (src) {
      pick.photos.push({ position: candidate.position, src });
    } else {
      pick.failed.push(candidate.position);
    }
  });
  return pick;
}
