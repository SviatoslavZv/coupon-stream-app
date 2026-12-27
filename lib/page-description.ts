// lib/page-description.ts

import { DESCRIPTION_LIMIT } from "@/lib/page-snippet";

/**
 * A meta description from the page's own intro: plain words, cut at a word
 * boundary within the search-result limit; the fallback when there is no intro.
 */
export function describeFromIntro(
  intro: string | null | undefined,
  fallback: string,
): string {
  const words = (intro ?? "")
    .replace(/^#+\s*/gm, "")
    .replace(/^-\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!words) return fallback;
  if (words.length <= DESCRIPTION_LIMIT) return words;

  const cut = words.slice(0, DESCRIPTION_LIMIT - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}
