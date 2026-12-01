// lib/image.ts

/**
 * True when the browser has already finished loading this picture and got nothing.
 * Pages are rendered on the server, so a picture may fail before React starts listening for onError:
 * call this from the ref callback to catch that case too.
 */
export function hasImageFailed(img: HTMLImageElement | null): boolean {
  return Boolean(img?.complete && img.naturalWidth === 0);
}
