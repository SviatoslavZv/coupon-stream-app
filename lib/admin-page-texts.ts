// lib/admin-page-texts.ts
//
// Page texts for the admin list and form (/admin/pages).

import "server-only";
import { requireAdmin } from "@/lib/auth";
import { readStoredFaq } from "@/lib/schemas/faq";
import type { PageText } from "@/lib/page-text-data";

/** Every saved page text, by key */
export async function getAllPageTexts(): Promise<Map<string, PageText>> {
  const supabase = await requireAdmin();

  const { data, error } = await supabase
    .from("page_texts")
    .select("key, intro, body, faq, updated_at");

  if (error) {
    throw new Error(`Failed to fetch page texts: ${error.message}`);
  }

  return new Map(
    data.map((row) => [
      row.key,
      {
        intro: row.intro,
        body: row.body,
        faq: readStoredFaq(row.faq),
        updatedAt: row.updated_at,
      },
    ]),
  );
}
