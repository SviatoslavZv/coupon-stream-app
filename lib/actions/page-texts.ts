// lib/actions/page-texts.ts

"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { firstErrorMessage } from "@/lib/schemas/common";
import { readFaqPairs } from "@/lib/schemas/faq";
import { pageTextSchema } from "@/lib/schemas/page-texts";
import { findPageTextSpec } from "@/lib/page-texts";
import { revalidatePageText } from "@/lib/revalidate";
import { ADMIN_ROUTES, withNotice } from "@/lib/constants/admin";
import type { FormState } from "@/types";

/** Saves one page's text and rebuilds only that page */
export async function savePageText(
  _prevState: FormState | null,
  formData: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const key = formData.get("key");
  const spec = typeof key === "string" ? findPageTextSpec(key) : undefined;
  if (!spec) {
    return { error: "Unknown page." };
  }

  const parsed = pageTextSchema(spec).safeParse({
    intro: formData.get("intro"),
    body: formData.get("body"),
    faq: readFaqPairs(formData),
  });
  if (!parsed.success) {
    return { error: firstErrorMessage(parsed.error) };
  }

  const { error } = await supabase.from("page_texts").upsert({
    key: spec.key,
    intro: parsed.data.intro,
    body: parsed.data.body,
    faq: parsed.data.faq,
  });
  if (error) {
    return { error: "Could not save the text. Please try again." };
  }

  revalidatePageText(spec.path);
  redirect(withNotice(ADMIN_ROUTES.pages, "saved"));
}
