// lib/page-text-data.ts
//
// Reads a page's editorial text (public.page_texts, written in /admin/pages).
// A page without a row yet gets null and shows only what the code gives it.

import { cache } from "react";
import { getPublicClient } from "@/lib/supabase/public";
import { CACHE_TAGS, cachedShared } from "@/lib/data-cache";
import { readStoredFaq } from "@/lib/schemas/faq";
import type { FaqItem } from "@/lib/constants/faq";

export interface PageText {
  intro: string | null;
  body: string | null;
  faq: FaqItem[];
  updatedAt: string;
}

/**
 * One page's text. No data cache: only that page reads it, and the page
 * itself is cached until the admin saves the text (lib/actions/page-texts.ts).
 */
export const getPageText = cache(
  async (key: string): Promise<PageText | null> => {
    const { data, error } = await getPublicClient()
      .from("page_texts")
      .select("intro, body, faq, updated_at")
      .eq("key", key)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch page text: ${error.message}`);
    }
    if (!data) return null;

    return {
      intro: data.intro,
      body: data.body,
      faq: readStoredFaq(data.faq),
      updatedAt: data.updated_at,
    };
  },
);

/**
 * When each page with written text last changed, by key: the sitemap lists
 * About and How we verify only once they have text (empty, they are noindex).
 */
export const getPageTextDates = cachedShared(
  "page-text-dates",
  async (): Promise<Record<string, string>> => {
    const { data, error } = await getPublicClient()
      .from("page_texts")
      .select("key, intro, body, updated_at");

    if (error) {
      throw new Error(`Failed to fetch page text dates: ${error.message}`);
    }
    return Object.fromEntries(
      data
        .filter((row) => row.intro || row.body)
        .map((row) => [row.key, row.updated_at]),
    );
  },
  [CACHE_TAGS.pageTexts],
);

/** True when the page has words of its own: an intro or a main text */
export function hasOwnText(text: PageText | null): text is PageText {
  return Boolean(text && (text.intro || text.body));
}
