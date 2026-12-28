// lib/page-description.ts

import { DESCRIPTION_LIMIT } from "@/lib/page-snippet";

/** A sentence ends with . ! or ? followed by a space (or the end of the text) */
const SENTENCE_PATTERN = /[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g;

/**
 * A meta description from the page's own intro: plain words, as many whole
 * sentences from the start as fit the search-result limit, so it never ends
 * mid-thought. Only when the first sentence alone is too long is it cut at a
 * word with "…". The fallback when there is no intro.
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

  const sentences = (words.match(SENTENCE_PATTERN) ?? []).map((sentence) =>
    sentence.trim(),
  );
  let description = "";
  for (const sentence of sentences) {
    const next = description ? `${description} ${sentence}` : sentence;
    if (next.length > DESCRIPTION_LIMIT) break;
    description = next;
  }
  if (description) return description;

  // The first sentence alone is too long: cut it at a word
  const cut = words.slice(0, DESCRIPTION_LIMIT - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}
